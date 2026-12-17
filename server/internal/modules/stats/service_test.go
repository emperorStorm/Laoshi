package stats

import (
	"testing"
	"time"
)

func TestNormalizePath(t *testing.T) {
	cases := map[string]string{
		"/":               "/",
		"/about":          "/about/",
		"/about/":         "/about/",
		"/work/coscool":   "/work/coscool/",
		"/work/sui-time/": "/work/sui-time/",
	}
	for input, want := range cases {
		got, ok := normalizePath(input)
		if !ok || got != want {
			t.Fatalf("normalizePath(%q) = %q, %v; want %q, true", input, got, ok, want)
		}
	}
	for _, input := range []string{"", "/api/v1/stats/summary", "/work/Bad_Slug/", "/work/coscool/extra", "/prototype/coscool/", "/assets/app.js"} {
		if got, ok := normalizePath(input); ok {
			t.Fatalf("normalizePath(%q) = %q, true; want rejection", input, got)
		}
	}
}

func TestVisitorHashIsStableAndPseudonymous(t *testing.T) {
	first := visitorHash("visitor-1234")
	if first != visitorHash("visitor-1234") {
		t.Fatal("same visitor must produce the same hash")
	}
	if first == visitorHash("visitor-5678") {
		t.Fatal("different visitors must produce different hashes")
	}
	if first == "visitor-1234" {
		t.Fatal("visitor identifier must not be stored directly")
	}
}

func TestTodayUsesSiteTimezone(t *testing.T) {
	service := &Service{now: func() time.Time { return time.Date(2026, 12, 17, 17, 30, 0, 0, time.UTC) }}
	if got := service.today(); got != "2026-12-18" {
		t.Fatalf("today() = %q, want 2026-12-18", got)
	}
}
