# Static ES modules
index.html and style.css provide the shell. js/app.js coordinates navigation and events, js/views.js renders lists, js/editor.js defines fields, js/model.js handles relationships and search, js/db.js owns persistence, js/backup.js handles interchange. vendor/ holds pinned offline assets. sw.js caches only application assets. tests/ runs outside production.

Prefer a small in-memory metadata collection and atomic snapshot writes with revision checks. Keep blobs separate. This simplifies subtree operations and rollback but scales with total text. Move to indexed per-record queries before large collections. Keep scheduling and timed sessions separate when introduced. Use native dialogs, escape interpolated text and sanitize Markdown. No remote embeds.
