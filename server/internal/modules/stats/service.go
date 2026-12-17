package stats

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/emperorStorm/Laoshi/server/internal/platform"
	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const statsZoneOffset = 8 * 3600

var (
	workPathPattern  = regexp.MustCompile(`^/work/[a-z0-9]+(?:-[a-z0-9]+)*/?$`)
	visitorIDPattern = regexp.MustCompile(`^[A-Za-z0-9_-]{8,128}$`)
)

type Service struct {
	pool   *pgxpool.Pool
	logger *slog.Logger
	now    func() time.Time
	limits *rateLimiter
}

type visitRequest struct {
	Path      string `json:"path"`
	VisitorID string `json:"visitorId"`
}

type Summary struct {
	TodayViews    int64 `json:"todayViews"`
	TodayVisitors int64 `json:"todayVisitors"`
	TotalViews    int64 `json:"totalViews"`
	TotalVisitors int64 `json:"totalVisitors"`
}

type rateWindow struct {
	start time.Time
	count int
}

type rateLimiter struct {
	mu      sync.Mutex
	windows map[string]rateWindow
}

func newRateLimiter() *rateLimiter {
	return &rateLimiter{windows: make(map[string]rateWindow)}
}

func (l *rateLimiter) allow(key string, limit int, window time.Duration) bool {
	now := time.Now()
	l.mu.Lock()
	defer l.mu.Unlock()
	for k, v := range l.windows {
		if now.Sub(v.start) >= window {
			delete(l.windows, k)
		}
	}
	current := l.windows[key]
	if current.start.IsZero() {
		current = rateWindow{start: now}
	}
	current.count++
	l.windows[key] = current
	return current.count <= limit
}

func (l *rateLimiter) release(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if current, ok := l.windows[key]; ok && current.count > 0 {
		current.count--
		l.windows[key] = current
	}
}

func New(pool *pgxpool.Pool, logger *slog.Logger) *Service {
	return &Service{
		pool:   pool,
		logger: logger,
		now:    time.Now,
		limits: newRateLimiter(),
	}
}

func (s *Service) Routes() http.Handler {
	r := chi.NewRouter()
	r.Post("/api/v1/stats/visit", s.visit)
	r.Get("/api/v1/stats/summary", s.summary)
	return r
}

func (s *Service) visit(w http.ResponseWriter, r *http.Request) {
	limitKey := "visit:" + platform.ClientIP(r)
	if !s.limits.allow(limitKey, 60, time.Minute) {
		s.limits.release(limitKey)
		writeError(w, http.StatusTooManyRequests, "请求过于频繁")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, 1024)
	defer r.Body.Close()
	var req visitRequest
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "无效的访问上报")
		return
	}
	var extra any
	if err := decoder.Decode(&extra); err != io.EOF {
		writeError(w, http.StatusBadRequest, "请求体只能包含一个 JSON 对象")
		return
	}
	path, ok := normalizePath(req.Path)
	if !ok {
		writeError(w, http.StatusBadRequest, "无效的页面路径")
		return
	}
	if !visitorIDPattern.MatchString(req.VisitorID) {
		writeError(w, http.StatusBadRequest, "无效的访客标识")
		return
	}
	if err := s.record(r.Context(), path, visitorHash(req.VisitorID)); err != nil {
		s.logger.Error("record visit failed", "error", err)
		writeError(w, http.StatusInternalServerError, "统计暂不可用")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (s *Service) summary(w http.ResponseWriter, r *http.Request) {
	if !s.limits.allow("summary:"+platform.ClientIP(r), 120, time.Minute) {
		writeError(w, http.StatusTooManyRequests, "请求过于频繁")
		return
	}
	result, err := s.loadSummary(r.Context())
	if err != nil {
		s.logger.Error("load stats summary failed", "error", err)
		writeError(w, http.StatusInternalServerError, "统计暂不可用")
		return
	}
	writeJSON(w, http.StatusOK, result)
}

func (s *Service) record(ctx context.Context, path, visitor string) error {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	_, err := s.pool.Exec(ctx, `
		INSERT INTO site_stats.daily_visits (day, path, visitor_hash, views)
		VALUES ($1::date, $2, $3, 1)
		ON CONFLICT (day, path, visitor_hash)
		DO UPDATE SET views = site_stats.daily_visits.views + 1, updated_at = now()`,
		s.today(), path, visitor)
	return err
}

func (s *Service) loadSummary(ctx context.Context) (Summary, error) {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	var result Summary
	err := s.pool.QueryRow(ctx, `
		SELECT
			COALESCE(SUM(views) FILTER (WHERE day = $1::date), 0)::bigint,
			COUNT(DISTINCT visitor_hash) FILTER (WHERE day = $1::date)::bigint,
			COALESCE(SUM(views), 0)::bigint,
			COUNT(DISTINCT visitor_hash)::bigint
		FROM site_stats.daily_visits`, s.today()).
		Scan(&result.TodayViews, &result.TodayVisitors, &result.TotalViews, &result.TotalVisitors)
	return result, err
}

func (s *Service) today() string {
	return s.now().In(time.FixedZone("CST", statsZoneOffset)).Format("2006-01-02")
}

func normalizePath(raw string) (string, bool) {
	if len(raw) == 0 || len(raw) > 128 {
		return "", false
	}
	switch raw {
	case "/":
		return "/", true
	case "/about", "/about/":
		return "/about/", true
	}
	if !workPathPattern.MatchString(raw) {
		return "", false
	}
	return strings.TrimSuffix(raw, "/") + "/", true
}

func visitorHash(id string) string {
	sum := sha256.Sum256([]byte("laoshi-stats:" + id))
	return hex.EncodeToString(sum[:])
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
