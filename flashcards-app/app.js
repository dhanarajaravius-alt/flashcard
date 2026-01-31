// ============= STATE MANAGEMENT =============
let state = {
    decks: [],
    currentDeckId: null,
    currentCardIndex: 0,
    isCardFlipped: false,
    editingCardId: null,
    editingDeckId: null,
    isShuffled: false,
    shuffledIndices: [],
    searchQuery: '',
    filteredCardIds: [],
};

// ============= STORAGE =============
function saveState() {
    const dataToSave = {
        decks: state.decks,
        lastDeckId: state.currentDeckId,
    };
    localStorage.setItem('flashcards-state', JSON.stringify(dataToSave));
}

function loadState() {
    const saved = localStorage.getItem('flashcards-state');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            state.decks = data.decks || [];
            state.currentDeckId = data.lastDeckId || null;
        } catch (e) {
            console.error('Error loading state:', e);
            state.decks = [];
        }
    }
}

// ============= UTILITY FUNCTIONS =============
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : ''}`;
    toast.textContent = message;
    toast.setAttribute('role', 'alert');
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('hide');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function switchScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

function getCurrentDeck() {
    return state.decks.find(d => d.id === state.currentDeckId);
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// ============= DECK MANAGEMENT =============
function createDeck(name, description = '') {
    const deck = {
        id: generateId(),
        name,
        description,
        cards: [],
        createdAt: new Date().toISOString(),
    };
    state.decks.push(deck);
    saveState();
    return deck;
}

function updateDeck(deckId, updates) {
    const deck = state.decks.find(d => d.id === deckId);
    if (deck) {
        Object.assign(deck, updates);
        saveState();
    }
}

function deleteDeck(deckId) {
    state.decks = state.decks.filter(d => d.id !== deckId);
    if (state.currentDeckId === deckId) {
        state.currentDeckId = null;
        switchScreen('deckScreen');
    }
    saveState();
}

function renderDecksList() {
    const decksList = document.getElementById('decksList');
    
    if (state.decks.length === 0) {
        decksList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📦</div>
                <p>No decks yet. Create one to get started!</p>
            </div>
        `;
        return;
    }

    decksList.innerHTML = state.decks.map(deck => `
        <div class="deck-item ${state.currentDeckId === deck.id ? 'active' : ''}" data-deck-id="${deck.id}">
            <div class="deck-info">
                <div class="deck-name">${escapeHtml(deck.name)}</div>
                <div class="deck-count">${deck.cards.length} card${deck.cards.length !== 1 ? 's' : ''}</div>
            </div>
            <div class="deck-actions">
                <button class="btn-secondary btn-study" data-deck-id="${deck.id}" aria-label="Study ${escapeHtml(deck.name)}">Study</button>
                <button class="btn-danger btn-delete-deck" data-deck-id="${deck.id}" aria-label="Delete ${escapeHtml(deck.name)}">Delete</button>
            </div>
        </div>
    `).join('');
}

function selectDeck(deckId) {
    state.currentDeckId = deckId;
    state.currentCardIndex = 0;
    state.isCardFlipped = false;
    state.searchQuery = '';
    state.filteredCardIds = [];
    document.getElementById('cardSearch').value = '';
    renderDeckDetail();
    renderDecksList();
}

function renderDeckDetail() {
    const deck = getCurrentDeck();
    if (!deck) return;

    document.getElementById('deckTitle').textContent = deck.name;
    renderCardsList();
    switchScreen('deckDetailScreen');
}

// ============= CARD MANAGEMENT =============
function addCard(deckId, front, back) {
    const deck = state.decks.find(d => d.id === deckId);
    if (!deck) return;

    const card = {
        id: generateId(),
        front,
        back,
        createdAt: new Date().toISOString(),
    };
    deck.cards.push(card);
    saveState();
    return card;
}

function updateCard(deckId, cardId, updates) {
    const deck = state.decks.find(d => d.id === deckId);
    if (!deck) return;

    const card = deck.cards.find(c => c.id === cardId);
    if (card) {
        Object.assign(card, updates);
        saveState();
    }
}

function deleteCard(deckId, cardId) {
    const deck = state.decks.find(d => d.id === deckId);
    if (deck) {
        deck.cards = deck.cards.filter(c => c.id !== cardId);
        saveState();
    }
}

function renderCardsList() {
    const deck = getCurrentDeck();
    const cardsList = document.getElementById('cardsList');
    const searchResultInfo = document.getElementById('searchResultInfo');

    if (!deck || deck.cards.length === 0) {
        cardsList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🗂️</div>
                <p>No cards in this deck yet. Add one to get started!</p>
            </div>
        `;
        searchResultInfo.style.display = 'none';
        return;
    }

    let cardsToDisplay = deck.cards;
    state.filteredCardIds = deck.cards.map(c => c.id);

    if (state.searchQuery.trim()) {
        const query = state.searchQuery.toLowerCase();
        cardsToDisplay = deck.cards.filter(card =>
            card.front.toLowerCase().includes(query) ||
            card.back.toLowerCase().includes(query)
        );
        state.filteredCardIds = cardsToDisplay.map(c => c.id);
        
        if (cardsToDisplay.length === 0) {
            cardsList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔍</div>
                    <p>No cards match your search.</p>
                </div>
            `;
            searchResultInfo.style.display = 'block';
            searchResultInfo.textContent = `Search: "${state.searchQuery}" (0 results)`;
            return;
        }

        searchResultInfo.style.display = 'block';
        searchResultInfo.textContent = `Search: "${state.searchQuery}" (${cardsToDisplay.length} of ${deck.cards.length})`;
    } else {
        searchResultInfo.style.display = 'none';
    }

    cardsList.innerHTML = cardsToDisplay.map((card, index) => `
        <div class="card-item">
            <div class="card-content">
                <div class="card-side">
                    <div class="card-label">Front</div>
                    <div class="card-text">${escapeHtml(card.front)}</div>
                </div>
                <div class="card-side">
                    <div class="card-label">Back</div>
                    <div class="card-text">${escapeHtml(card.back)}</div>
                </div>
            </div>
            <div class="card-actions">
                <button class="btn-secondary btn-edit-card" data-card-id="${card.id}" aria-label="Edit this card">Edit</button>
                <button class="btn-danger btn-delete-card" data-card-id="${card.id}" aria-label="Delete this card">Delete</button>
            </div>
        </div>
    `).join('');
}

// ============= STUDY MODE =============
function startStudy(deckId) {
    state.currentDeckId = deckId;
    state.currentCardIndex = 0;
    state.isCardFlipped = false;
    state.isShuffled = false;
    state.shuffledIndices = [];

    const deck = getCurrentDeck();
    if (!deck || deck.cards.length === 0) {
        showToast('This deck has no cards to study!', 'error');
        return;
    }

    state.shuffledIndices = deck.cards.map((_, i) => i);
    renderStudyCard();
    switchScreen('studyScreen');
}

function shuffleCards() {
    state.isShuffled = !state.isShuffled;

    if (state.isShuffled) {
        const indices = [...state.shuffledIndices];
        for (let i = indices.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [indices[i], indices[j]] = [indices[j], indices[i]];
        }
        state.shuffledIndices = indices;
        showToast('Cards shuffled');
    } else {
        const deck = getCurrentDeck();
        state.shuffledIndices = deck.cards.map((_, i) => i);
        showToast('Original order restored');
    }

    state.currentCardIndex = 0;
    state.isCardFlipped = false;
    renderStudyCard();
}

function renderStudyCard() {
    const deck = getCurrentDeck();
    const cardIndex = state.shuffledIndices[state.currentCardIndex];
    const card = deck.cards[cardIndex];
    const studyContent = document.getElementById('studyContent');

    document.getElementById('currentCardIndex').textContent = state.currentCardIndex + 1;
    document.getElementById('totalCards').textContent = deck.cards.length;
    
    const shuffleIndicator = document.getElementById('shuffleIndicator');
    if (state.isShuffled) {
        shuffleIndicator.style.display = 'inline-block';
    } else {
        shuffleIndicator.style.display = 'none';
    }

    const progressPercent = ((state.currentCardIndex + 1) / deck.cards.length) * 100;
    document.getElementById('progressFill').style.width = progressPercent + '%';

    const isFlipped = state.isCardFlipped;
    
    // Create or update study card with flipped class for smooth animation
    let studyCard = document.getElementById('studyCardElement');
    if (!studyCard) {
        studyContent.innerHTML = `
            <div class="study-card" id="studyCardElement">
                <div class="study-card-content"></div>
                <div class="study-card-label"></div>
            </div>
        `;
        studyCard = document.getElementById('studyCardElement');
        studyCard.addEventListener('click', flipStudyCard);
    }
    
    // Update content and flip state
    studyCard.querySelector('.study-card-content').textContent = escapeHtml(isFlipped ? card.back : card.front);
    studyCard.querySelector('.study-card-label').textContent = isFlipped ? 'Answer' : 'Question';
    
    // Apply flip class for CSS animation
    if (isFlipped) {
        studyCard.classList.add('flipped');
    } else {
        studyCard.classList.remove('flipped');
    }

    const prevBtn = document.getElementById('prevCardBtn');
    const nextBtn = document.getElementById('nextCardBtn');

    prevBtn.disabled = state.currentCardIndex === 0;
    nextBtn.disabled = state.currentCardIndex === deck.cards.length - 1;
}

function flipStudyCard() {
    state.isCardFlipped = !state.isCardFlipped;
    renderStudyCard();
}

function nextStudyCard() {
    const deck = getCurrentDeck();
    if (state.currentCardIndex < deck.cards.length - 1) {
        state.currentCardIndex++;
        state.isCardFlipped = false;
        renderStudyCard();
    }
}

function prevStudyCard() {
    if (state.currentCardIndex > 0) {
        state.currentCardIndex--;
        state.isCardFlipped = false;
        renderStudyCard();
    }
}

// ============= MODALS =============
let focusedElementBeforeModal = null;

function getFocusableElements(container) {
    const focusableSelectors = [
        'button',
        'input:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])'
    ];
    return Array.from(container.querySelectorAll(focusableSelectors.join(', ')));
}

function trapFocus(modal) {
    const focusableElements = getFocusableElements(modal);
    if (focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    function handleTabKey(e) {
        if (e.key !== 'Tab') return;

        if (e.shiftKey) {
            if (document.activeElement === firstElement) {
                e.preventDefault();
                lastElement.focus();
            }
        } else {
            if (document.activeElement === lastElement) {
                e.preventDefault();
                firstElement.focus();
            }
        }
    }

    modal.addEventListener('keydown', handleTabKey);
    modal._focusTrapHandler = handleTabKey;
    firstElement.focus();
}

function removeFocusTrap(modal) {
    if (modal._focusTrapHandler) {
        modal.removeEventListener('keydown', modal._focusTrapHandler);
        delete modal._focusTrapHandler;
    }
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    focusedElementBeforeModal = document.activeElement;
    modal.classList.add('active');
    trapFocus(modal);

    // ESC key to close
    const handleEscKey = (e) => {
        if (e.key === 'Escape') {
            closeModal(modalId);
        }
    };
    modal._escHandler = handleEscKey;
    modal.addEventListener('keydown', handleEscKey);
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.classList.remove('active');
    removeFocusTrap(modal);

    if (modal._escHandler) {
        modal.removeEventListener('keydown', modal._escHandler);
        delete modal._escHandler;
    }

    // Return focus to the element that opened the modal
    if (focusedElementBeforeModal && focusedElementBeforeModal.focus) {
        setTimeout(() => focusedElementBeforeModal.focus(), 0);
    }
}

function openNewDeckModal() {
    state.editingDeckId = null;
    document.getElementById('deckModalTitle').textContent = 'New Deck';
    document.getElementById('deckName').value = '';
    document.getElementById('deckDescription').value = '';
    openModal('deckModal');
}

function openEditDeckModal(deckId) {
    const deck = state.decks.find(d => d.id === deckId);
    if (!deck) return;

    state.editingDeckId = deckId;
    document.getElementById('deckModalTitle').textContent = 'Edit Deck';
    document.getElementById('deckName').value = deck.name;
    document.getElementById('deckDescription').value = deck.description || '';
    openModal('deckModal');
}

function saveDeck() {
    const name = document.getElementById('deckName').value.trim();
    const description = document.getElementById('deckDescription').value.trim();

    if (!name) {
        showToast('Please enter a deck name', 'error');
        return;
    }

    if (state.editingDeckId) {
        updateDeck(state.editingDeckId, { name, description });
        showToast('Deck updated');
    } else {
        createDeck(name, description);
        showToast('Deck created');
    }

    closeModal('deckModal');
    renderDecksList();
}

function openEditCardModal(cardId) {
    const deck = getCurrentDeck();
    const card = deck.cards.find(c => c.id === cardId);
    if (!card) return;

    state.editingCardId = cardId;
    document.getElementById('cardModalTitle').textContent = 'Edit Card';
    document.getElementById('editCardFront').value = card.front;
    document.getElementById('editCardBack').value = card.back;
    openModal('cardModal');
}

function saveCard() {
    const front = document.getElementById('editCardFront').value.trim();
    const back = document.getElementById('editCardBack').value.trim();

    if (!front || !back) {
        showToast('Please fill in both sides of the card', 'error');
        return;
    }

    if (state.editingCardId) {
        updateCard(state.currentDeckId, state.editingCardId, { front, back });
        showToast('Card updated');
    }

    closeModal('cardModal');
    renderCardsList();
}

// ============= IMPORT/EXPORT =============
function exportDecks() {
    const dataStr = JSON.stringify(state.decks, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `flashcards-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Decks exported');
}

function importDecks(jsonStr) {
    try {
        const imported = JSON.parse(jsonStr);
        
        if (!Array.isArray(imported)) {
            throw new Error('Invalid format');
        }

        state.decks = imported;
        saveState();
        renderDecksList();
        showToast('Decks imported successfully');
        closeModal('importModal');
    } catch (e) {
        showToast('Invalid JSON format', 'error');
    }
}

// ============= EVENT LISTENERS =============
document.addEventListener('DOMContentLoaded', () => {
    loadState();
    renderDecksList();

    // Header buttons
    document.getElementById('newDeckBtn').addEventListener('click', openNewDeckModal);
    document.getElementById('exportBtn').addEventListener('click', exportDecks);
    document.getElementById('importBtn').addEventListener('click', () => {
        openModal('importModal');
    });

    // Deck modal
    document.getElementById('saveDeckBtn').addEventListener('click', saveDeck);
    document.getElementById('cancelDeckBtn').addEventListener('click', () => {
        closeModal('deckModal');
    });

    // Deck detail
    document.getElementById('studyDeckBtn').addEventListener('click', () => {
        startStudy(state.currentDeckId);
    });
    document.getElementById('editDeckBtn').addEventListener('click', () => {
        openEditDeckModal(state.currentDeckId);
    });
    document.getElementById('deleteDeckBtn').addEventListener('click', () => {
        if (confirm('Are you sure you want to delete this deck?')) {
            deleteDeck(state.currentDeckId);
            renderDecksList();
            showToast('Deck deleted');
        }
    });

    // Card management
    document.getElementById('addCardBtn').addEventListener('click', () => {
        const front = document.getElementById('cardFront').value.trim();
        const back = document.getElementById('cardBack').value.trim();

        if (!front || !back) {
            showToast('Please fill in both sides of the card', 'error');
            return;
        }

        addCard(state.currentDeckId, front, back);
        document.getElementById('cardFront').value = '';
        document.getElementById('cardBack').value = '';
        renderCardsList();
        showToast('Card added');

        document.querySelector('[data-tab="cards"]').click();
    });

    document.getElementById('clearCardFormBtn').addEventListener('click', () => {
        document.getElementById('cardFront').value = '';
        document.getElementById('cardBack').value = '';
    });

    // Card modal
    document.getElementById('saveCardBtn').addEventListener('click', saveCard);
    document.getElementById('cancelCardBtn').addEventListener('click', () => {
        closeModal('cardModal');
    });

    // Delegated event handlers for deck items (avoid duplicate listeners on re-render)
    const decksList = document.getElementById('decksList');
    decksList.addEventListener('click', (e) => {
        const deckItem = e.target.closest('.deck-item');
        const studyBtn = e.target.closest('.btn-study');
        const deleteBtn = e.target.closest('.btn-delete-deck');

        if (deleteBtn && deckItem) {
            e.stopPropagation();
            const deckId = deleteBtn.dataset.deckId;
            if (confirm('Are you sure you want to delete this deck?')) {
                deleteDeck(deckId);
                renderDecksList();
                showToast('Deck deleted');
            }
        } else if (studyBtn && deckItem) {
            e.stopPropagation();
            startStudy(studyBtn.dataset.deckId);
        } else if (deckItem && !studyBtn && !deleteBtn) {
            selectDeck(deckItem.dataset.deckId);
        }
    });

    // Delegated event handlers for card items (avoid duplicate listeners on re-render)
    const cardsList = document.getElementById('cardsList');
    cardsList.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.btn-edit-card');
        const deleteBtn = e.target.closest('.btn-delete-card');

        if (editBtn) {
            const cardId = editBtn.dataset.cardId;
            openEditCardModal(cardId);
        } else if (deleteBtn) {
            const cardId = deleteBtn.dataset.cardId;
            if (confirm('Are you sure you want to delete this card?')) {
                deleteCard(state.currentDeckId, cardId);
                renderCardsList();
                showToast('Card deleted');
            }
        }
    });

    // Study mode
    document.getElementById('exitStudyBtn').addEventListener('click', () => {
        switchScreen('deckDetailScreen');
    });
    document.getElementById('flipCardBtn').addEventListener('click', flipStudyCard);
    document.getElementById('nextCardBtn').addEventListener('click', nextStudyCard);
    document.getElementById('prevCardBtn').addEventListener('click', prevStudyCard);
    document.getElementById('shuffleBtn').addEventListener('click', shuffleCards);

    // Import modal
    document.getElementById('confirmImportBtn').addEventListener('click', () => {
        const jsonStr = document.getElementById('importTextarea').value.trim();
        if (!jsonStr) {
            showToast('Please paste JSON data', 'error');
            return;
        }
        importDecks(jsonStr);
        document.getElementById('importTextarea').value = '';
    });

    document.getElementById('cancelImportBtn').addEventListener('click', () => {
        closeModal('importModal');
        document.getElementById('importTextarea').value = '';
    });

    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;
            
            document.querySelectorAll('.tab-btn').forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-selected', 'false');
            });
            
            document.querySelectorAll('.tab-content').forEach(tab => {
                tab.classList.remove('active');
            });
            
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
            document.getElementById(tabName + 'Tab').classList.add('active');
        });
    });

    // Search functionality
    const cardSearch = document.getElementById('cardSearch');
    const clearSearchBtn = document.getElementById('clearSearchBtn');

    cardSearch.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderCardsList();
    });

    clearSearchBtn.addEventListener('click', () => {
        state.searchQuery = '';
        cardSearch.value = '';
        renderCardsList();
        cardSearch.focus();
    });

    // Close modals when clicking outside
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal.id);
            }
        });
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (document.getElementById('studyScreen').classList.contains('active')) {
            if (e.key === 'ArrowLeft') {
                prevStudyCard();
            } else if (e.key === 'ArrowRight') {
                nextStudyCard();
            } else if (e.key === ' ') {
                e.preventDefault();
                flipStudyCard();
            }
        }

        if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
            if (document.getElementById('deckDetailScreen').classList.contains('active')) {
                e.preventDefault();
                const searchBox = document.getElementById('cardSearch');
                if (searchBox) {
                    searchBox.focus();
                    searchBox.select();
                }
            }
        }
    });

    // Enter key in modals
    document.getElementById('deckName').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            saveDeck();
        }
    });

    document.getElementById('importTextarea').addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && e.ctrlKey) {
            document.getElementById('confirmImportBtn').click();
        }
    });
});
