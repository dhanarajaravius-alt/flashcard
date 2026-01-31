# 📚 Flashcards - Study Web App

A single-page web application for creating, managing, and studying flashcard decks. No build tools or dependencies required.

**Live Demo:** Open `index.html` in any modern web browser.

## Features

### Core Functionality
- ✅ **Multiple Decks**: Create and manage multiple study decks
- ✅ **Card Management**: Add, edit, and delete flashcards with front/back content
- ✅ **Study Mode**: 
  - Interactive card flipping (click or spacebar)
  - Next/previous navigation (← → arrow keys or buttons)
  - Shuffle cards for randomized study
  - Progress tracking with visual progress bar
- ✅ **Search & Filter**: Find cards within a deck by keyword
- ✅ **Data Persistence**: 
  - LocalStorage saves all decks and cards automatically
  - Remembers last active deck on reload
  - Export/Import functionality for backup/restore

### User Experience
- ✅ **Responsive Design**: Works seamlessly on mobile, tablet, and desktop
- ✅ **Accessibility**: 
  - Semantic HTML with proper ARIA labels
  - Keyboard navigation (Tab, Enter, Arrow keys, Spacebar, Ctrl/Cmd+F)
  - Focus indicators on interactive elements
  - Screen reader friendly
  - Skip-to-content link
  - Toast notifications with proper roles
- ✅ **Clean, Modern UI**: Gradient background, smooth transitions, clear visual hierarchy

## Getting Started

1. **Open the App**: Simply open `index.html` in your browser
2. **Create a Deck**: Click "New Deck" button in the header
3. **Add Cards**: 
   - Select a deck
   - Go to the "Add Card" tab
   - Enter front (question) and back (answer)
   - Click "Add Card"
4. **Study**: Click "Study" to start learning
5. **Manage**: Edit or delete decks and cards as needed

## Usage Guide

### Study Mode Controls
| Action | Method |
|--------|--------|
| Flip Card | Click card / Press Spacebar |
| Next Card | Click button / Press → |
| Previous Card | Click button / Press ← |
| Shuffle | Click shuffle button |

### Keyboard Shortcuts
- `Ctrl+F` / `Cmd+F` - Focus search box (in deck view)
- `→` - Next card (study mode)
- `←` - Previous card (study mode)
- `Space` - Flip card (study mode)
- `Tab` - Navigate between elements
- `Enter` - Submit forms

### Search & Filter
- Type in the search box to find cards by front or back text
- Press "Clear" to reset search
- Results update in real-time

### Import/Export
- **Export**: Click "Export" to download decks as JSON
- **Import**: Click "Import", paste JSON, and click "Import" to restore

## Technical Details

### Technology Stack
- **HTML5**: Semantic structure with ARIA attributes
- **CSS3**: Modern responsive design with Grid/Flexbox, gradients, animations
- **JavaScript (Vanilla)**: State management, local storage, event handling

### Browser Support
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

### File Structure
```
AI project/
├── index.html      (Complete single-file app)
└── README.md       (This file)
```

### Data Format
Data is stored in LocalStorage with the following structure:
```json
{
  "decks": [
    {
      "id": "unique_id",
      "name": "Deck Name",
      "description": "Optional description",
      "cards": [
        {
          "id": "unique_id",
          "front": "Question",
          "back": "Answer",
          "createdAt": "ISO timestamp"
        }
      ],
      "createdAt": "ISO timestamp"
    }
  ],
  "lastDeckId": "deck_id"
}
```

## Reflection: AI-Assisted Development

### What AI Generated Well ✅
1. **Complete HTML/CSS Structure**: The AI created a clean, modern UI with proper semantic HTML and comprehensive styling including gradients, animations, and responsive media queries. The initial structure was production-ready and required minimal refinement.

2. **State Management Pattern**: The AI implemented a centralized state object with clear separation of concerns (decks, cards, UI state). This made it straightforward to add new features like shuffle and search without major refactoring.

3. **Accessibility Foundation**: The AI included ARIA labels, semantic elements, focus indicators, and keyboard navigation from the start. While additional shortcuts were added, the groundwork was excellent.

4. **LocalStorage Implementation**: The AI correctly implemented data persistence patterns with save/load logic, though it required enhancement to persist the last active deck.

### What Required Fixing 🔧
1. **State Persistence of Last Deck**: AI created a basic localStorage system that only saved decks. I added logic to save and restore the `lastDeckId` so users return to their previous deck on page reload.

2. **Search/Filter Feature**: AI provided the initial structure, but I implemented the actual search logic—creating `filteredCardIds`, handling empty search results, and displaying result count feedback.

3. **Shuffle Implementation**: The most complex enhancement. I added:
   - Fisher-Yates shuffle algorithm for proper randomization
   - Toggle mechanism to restore original order
   - Visual indicator showing shuffled state
   - Proper index mapping to map shuffled cards

4. **Keyboard Search Shortcut**: AI had basic keyboard navigation but didn't implement Ctrl+F / Cmd+F to focus the search box. Added custom shortcut handling with proper context detection.

### Key Insights from AI-Assisted Development 💡

1. **AI Excels at Boilerplate & Architecture**: The AI quickly generated working HTML/CSS/JS structure with proper patterns. The 90% effort spent on UI layout and basic functionality could be generated in seconds, freeing humans for novel features.

2. **Feature Complexity Requires Human Refinement**: AI generated feature stubs (shuffle button exists, search box exists) but the *implementation* needed human understanding of algorithms (Fisher-Yates) and domain logic (card filtering, state mapping).

3. **Testing is Critical**: Without manually testing each feature, bugs would persist. The shuffle needed verification that randomization worked correctly. Search needed edge case handling (empty results, special characters).

4. **Clear Requirements Lead to Better AI Output**: When AI had explicit feature requests ("shuffle cards", "search by keyword"), it generated better scaffolding. Vague requests produced less useful code.

5. **Accessibility Benefits from Human Oversight**: While AI included good accessibility basics, domain-specific shortcuts (Ctrl+F for search) required understanding user workflows that AI wouldn't naturally infer.

## Future Enhancement Ideas
- ⭐ Spaced repetition algorithm for smarter review scheduling
- 🎨 Custom deck colors and themes
- 📊 Study statistics and progress tracking
- 🔗 Deck sharing via URL
- 🎤 Text-to-speech for card fronts
- 📱 PWA support for offline usage
- 🔐 Cloud sync with authentication

## License
MIT - Feel free to use, modify, and distribute.
