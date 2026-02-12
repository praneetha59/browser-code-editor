import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import './App.css';

/**
 * Performance Optimization: Debounce for expensive tasks like syntax highlighting.
 * Ensures the function only fires after activity has ceased for the specified delay.
 */
function debounce(fn, delay) {
  let timer = null;
  return function(...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

function App() {
  const [text, setText] = useState("");
  const [events, setEvents] = useState([]);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [chordState, setChordState] = useState(null);
  const highlightCountRef = useRef(0);
  
  // Ref to track typing timing for logical undo grouping
  const lastTypeTimeRef = useRef(0);

  /**
   * Requirement: Log specific actions to the dashboard
   */
  const logAction = (msg) => {
    setEvents(prev => [{ 
      type: "ACTION", 
      key: msg, 
      timestamp: new Date().toLocaleTimeString() 
    }, ...prev].slice(0, 20));
  };

  /**
   * Requirement: Syntax highlighting must be debounced (min 150ms)
   * We use useCallback to ensure the debounced function is stable across renders.
   */
  const runSyntaxHighlighting = useCallback(
    debounce(() => {
      highlightCountRef.current += 1;
    }, 150), 
  []);

  /**
   * Contract: Expose specific functions to the window object for automated testing
   */
  useEffect(() => {
    window.getEditorState = () => ({ 
      content: text, 
      historySize: undoStack.length 
    });
    window.getHighlightCallCount = () => highlightCountRef.current;
    
    return () => {
      delete window.getEditorState;
      delete window.getHighlightCallCount;
    };
  }, [text, undoStack]);

  /**
   * Core Logic: Managed History Stack (Memento Pattern).
   * Groups rapid typing into a single undo step.
   */
  const updateTextWithHistory = (newText, isManualAction = false) => {
    const now = Date.now();
    
    // Grouping logic: Save to undo stack if it's a manual shortcut OR if user paused for > 1s
    if (isManualAction || (now - lastTypeTimeRef.current > 1000)) {
      setUndoStack(prev => [...prev, text]);
      setRedoStack([]); 
    }
    
    lastTypeTimeRef.current = now;
    setText(newText);
    runSyntaxHighlighting();
  };

  const handleKeyDown = (e) => {
    // Contract: Log every keyboard event to the dashboard
    setEvents(prev => [{ 
      type: e.type, 
      key: e.key, 
      timestamp: new Date().toLocaleTimeString() 
    }, ...prev].slice(0, 20));

    const { selectionStart, selectionEnd, value } = e.target;
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const modifier = isMac ? e.metaKey : e.ctrlKey;

    // --- 1. CHORD LOGIC (Ctrl+K -> Ctrl+C) ---
    if (chordState === 'K_PRESSED') {
      if (modifier && e.key.toLowerCase() === 'c') {
        e.preventDefault(); 
        logAction("Action: Chord Success"); 
        setChordState(null);
        return;
      }
    }
    if (modifier && e.key.toLowerCase() === 'k') {
      e.preventDefault(); 
      setChordState('K_PRESSED');
      logAction("Chord Started: Ctrl+K");
      setTimeout(() => setChordState(null), 2000); 
      return;
    }

    // --- 2. TOGGLE COMMENT (Ctrl+/) ---
    if (modifier && e.key === '/') {
      e.preventDefault();
      const lines = value.split('\n');
      const lineIndex = value.substring(0, selectionStart).split('\n').length - 1;
      let lineContent = lines[lineIndex];
      
      if (lineContent.trimStart().startsWith('// ')) {
        lines[lineIndex] = lineContent.replace('// ', '');
      } else {
        lines[lineIndex] = '// ' + lineContent;
      }
      updateTextWithHistory(lines.join('\n'), true);
      return;
    }

    // --- 3. AUTO-INDENT ON ENTER ---
    if (e.key === 'Enter') {
      e.preventDefault();
      const linesBefore = value.substring(0, selectionStart).split('\n');
      const currentLine = linesBefore[linesBefore.length - 1];
      const indentation = currentLine.match(/^(\s*)/)[0]; 
      
      const newText = value.substring(0, selectionStart) + "\n" + indentation + value.substring(selectionEnd);
      updateTextWithHistory(newText, true);
      
      // Move cursor to the new line with the correct indentation level
      setTimeout(() => {
        const newPos = selectionStart + 1 + indentation.length;
        e.target.selectionStart = e.target.selectionEnd = newPos;
      }, 0);
      return;
    }

    // --- 4. TAB INDENT/OUTDENT (2 Spaces) ---
    if (e.key === 'Tab') {
      e.preventDefault(); // Maintain focus within editor
      
      if (e.shiftKey) {
        // Outdent: Remove 2 spaces
        const lines = value.split('\n');
        const lineIndex = value.substring(0, selectionStart).split('\n').length - 1;
        if (lines[lineIndex].startsWith("  ")) {
          lines[lineIndex] = lines[lineIndex].substring(2);
          updateTextWithHistory(lines.join('\n'), true);
          setTimeout(() => {
            e.target.selectionStart = e.target.selectionEnd = Math.max(0, selectionStart - 2);
          }, 0);
        }
      } else {
        // Indent: Insert 2 spaces
        const indent = "  "; 
        updateTextWithHistory(value.substring(0, selectionStart) + indent + value.substring(selectionEnd), true);
        setTimeout(() => {
          e.target.selectionStart = e.target.selectionEnd = selectionStart + indent.length;
        }, 0);
      }
      return;
    }

    // --- 5. SAVE (Ctrl+S) ---
    if (modifier && e.key.toLowerCase() === 's') {
      e.preventDefault(); 
      logAction("Action: Save");
      return;
    }

    // --- 6. UNDO/REDO (Ctrl+Z / Ctrl+Shift+Z) ---
    if (modifier && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) { // REDO
        if (redoStack.length > 0) {
          const next = redoStack[redoStack.length - 1];
          setUndoStack(p => [...p, text]);
          setRedoStack(p => p.slice(0, -1));
          setText(next);
          logAction("Redo");
        }
      } else { // UNDO
        if (undoStack.length > 0) {
          const prev = undoStack[undoStack.length - 1];
          setRedoStack(p => [...p, text]);
          setUndoStack(p => p.slice(0, -1));
          setText(prev);
          logAction("Undo");
        }
      }
    }
  };

  return (
    <div className="app-container" data-test-id="editor-container">
      <div className="editor-section">
        <h2>Code Editor</h2>
        <textarea 
          className="editor-input" 
          data-test-id="editor-input"
          value={text}
          onKeyDown={handleKeyDown}
          onInput={(e) => updateTextWithHistory(e.target.value)}
          placeholder="Start typing code here..."
        ></textarea>
      </div>

      <div className="dashboard-section" data-test-id="event-dashboard">
        <h2>Event Debugging Dashboard</h2>
        <div className="event-log-list" data-test-id="event-log-list">
          {events.length === 0 && <p className="empty-msg">No events recorded yet.</p>}
          {events.map((ev, index) => (
            <div 
              key={index} 
              className={`event-log-entry ${ev.type === 'ACTION' ? 'action-highlight' : ''}`} 
              data-test-id="event-log-entry"
            >
              <small>{ev.timestamp}</small> | <span className="ev-type">{ev.type}</span>: <span className="ev-key">{ev.key}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;