package middleware

import (
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

// RateLimit allows `limit` requests per user in each rolling `window` (in memory: one instance, resets on restart).
// It keeps only timestamps, never request content.
func RateLimit(limit int, window time.Duration, now func() time.Time) gin.HandlerFunc {
	var mu sync.Mutex
	hits := map[string][]time.Time{}
	return func(c *gin.Context) {
		uid, t := UserID(c), now()
		mu.Lock()
		recent := hits[uid][:0:0]
		for _, h := range hits[uid] {
			if t.Sub(h) < window {
				recent = append(recent, h)
			}
		}
		if len(recent) >= limit {
			hits[uid] = recent
			mu.Unlock()
			wait := window - t.Sub(recent[0]) // until the oldest hit leaves the window
			c.Header("Retry-After", strconv.Itoa(int(wait.Seconds())+1))
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{"error": "rate_limited", "message": "ส่งถี่ไปหน่อย รอสักครู่แล้วลองใหม่นะ"})
			return
		}
		hits[uid] = append(recent, t)
		if len(hits) > 1000 { // drop users with no recent activity so the map cannot grow forever
			for k, v := range hits {
				if k != uid && t.Sub(v[len(v)-1]) >= window {
					delete(hits, k)
				}
			}
		}
		mu.Unlock()
		c.Next()
	}
}
