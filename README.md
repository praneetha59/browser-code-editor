# Browser Code Editor

Advanced React code editor with full keyboard shortcut suite, undo/redo history, debounced syntax highlighting, and Docker containerization.

[![Docker](https://img.shields.io/badge/Docker-Ready-blue)](https://hub.docker.com/) [![React](https://img.shields.io/badge/React-18-green)](https://reactjs.org/) [![Vite](https://img.shields.io/badge/Vite-7.3-orange)](https://vitejs.dev/)

## ✨ Features

- **Full Keyboard Shortcuts**: Ctrl+S (save), Ctrl+Z/Y (undo/redo), Ctrl+/ (toggle comment), Tab/Shift+Tab (indent), Ctrl+K→Ctrl+C (chord)
- **Smart Auto-indent** on Enter
- **Real-time Event Dashboard** with keyboard logging
- **Memento Pattern** undo/redo with typing grouping
- **Debounced Syntax Highlighting** (150ms)
- **Cross-platform** (Ctrl/Cmd support)
- **Production Docker** setup with healthchecks

## 🚀 Quick Start

```bash
# Clone & Run with Docker (Recommended)
docker compose up --build -d

# Access the editor
# http://localhost:3005


Open: http://localhost:3005

✨ Features
Ctrl+S/Cmd+S: Save (logged)

Ctrl+Z/Cmd+Z: Undo

Ctrl+Shift+Z: Redo

Ctrl+/: Toggle // comment

Tab: Indent 2 spaces

Shift+Tab: Outdent

Enter: Auto-indent

Ctrl+K → Ctrl+C: Chord (2s)

🧪 Test APIs
window.getEditorState()     // {content: "...", historySize: 3}
window.getHighlightCallCount()  // Debounce count

