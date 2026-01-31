# Flashcards App - Quick Reference

## Features at a Glance

| Feature | Status | How to Use |
|---------|--------|-----------|
| Create Decks | ✅ | Click "New Deck" → Enter name → Save |
| Edit Decks | ✅ | Select deck → Click "Edit" → Modify → Save |
| Delete Decks | ✅ | Select deck → Click "Delete" → Confirm |
| Add Cards | ✅ | Select deck → "Add Card" tab → Enter front/back → Add |
| Edit Cards | ✅ | Click "Edit" on any card → Modify → Save |
| Delete Cards | ✅ | Click "Delete" on any card → Confirm |
| Study Mode | ✅ | Click "Study" → Click card to flip → Navigate |
| Shuffle Cards | ✅ | In study mode, click "🔀 Shuffle" |
| Search Cards | ✅ | In deck, type in search box → Real-time filter |
| Export Data | ✅ | Click "Export" → Downloads JSON file |
| Import Data | ✅ | Click "Import" → Paste JSON → Import |

## Keyboard Shortcuts

```
← → Arrow Keys     Navigate cards in study mode
Space              Flip card in study mode
Ctrl+F / Cmd+F     Focus search box (in deck view)
Tab                Navigate between elements
Enter              Submit forms / Activate buttons
Escape             Close modals
```

## File Organization

```
index.html              Complete single-file app (1,700 lines)
README.md              Main documentation
IMPLEMENTATION.md      Technical details & reflection
QUICK_REFERENCE.md     This file
.gitignore            Git configuration
.git/                 Local repository
```

## Getting Started (30 seconds)

1. **Open** → Double-click `index.html`
2. **Create** → Click "New Deck", enter name, save
3. **Add Cards** → Click "Add Card", enter front/back, add
4. **Study** → Click "Study", click cards to flip, use arrow keys
5. **Done** → Data saves automatically

## Tips & Tricks

- 💡 Use meaningful deck names to organize by subject
- 💡 Make cards specific - focus on one concept per card
- 💡 Test yourself in shuffle mode for better retention
- 💡 Search to find cards quickly in large decks
- 💡 Export decks before major changes as backup
- 💡 Use Ctrl+F (or Cmd+F) to quickly search cards

## Troubleshooting

**Q: My data disappeared!**
A: Check browser privacy settings. LocalStorage may be cleared. Use export to backup!

**Q: Search not working?**
A: Search is case-insensitive. It checks both front and back of cards.

**Q: Shuffle not randomizing?**
A: It uses Fisher-Yates algorithm. Click shuffle again to reshuffle.

**Q: Can I edit while studying?**
A: Exit study mode first (← Back to Deck), then edit.

**Q: How do I restore from backup?**
A: Click "Import", paste the JSON file contents, click "Import".

## Browser Requirements

- Modern browser (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
- LocalStorage enabled
- JavaScript enabled
- Screen size 320px+ (mobile friendly)

## Contact & Support

Found a bug? Have a suggestion? Issues can be reported via GitHub.

---

Last updated: January 30, 2026
