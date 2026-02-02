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
// Storage version for migration support
const STORAGE_VERSION = 1;
const STORAGE_KEY = 'flashcards-state';

/**
 * Save state to LocalStorage with versioning
 * Includes: decks array, last active deck, metadata
 */
function saveState() {
    try {
        const dataToSave = {
            version: STORAGE_VERSION,
            timestamp: new Date().toISOString(),
            decks: state.decks,
            lastDeckId: state.currentDeckId,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
    } catch (e) {
        // Handle storage quota exceeded or other errors
        if (e.name === 'QuotaExceededError') {
            console.warn('LocalStorage quota exceeded');
            showToast('Storage limit reached. Some data may not be saved.', 'error');
        } else {
            console.error('Error saving state:', e);
        }
    }
}

/**
 * Load state from LocalStorage with version checking and safe parsing
 * Falls back to empty state on corruption
 * Restores last active deck if available
 */
function loadState() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) {
            console.log('No saved state found, starting fresh');
            return;
        }

        const data = JSON.parse(saved);
        
        // Validate version
        if (data.version && data.version !== STORAGE_VERSION) {
            console.warn(`Storage version mismatch: ${data.version} vs ${STORAGE_VERSION}`);
            // Could implement migration logic here
        }

        // Safely assign decks with validation
        if (Array.isArray(data.decks)) {
            state.decks = data.decks;
        } else {
            console.warn('Invalid decks array in storage');
            state.decks = [];
        }

        // Restore last active deck if it still exists
        if (data.lastDeckId && state.decks.some(d => d.id === data.lastDeckId)) {
            state.currentDeckId = data.lastDeckId;
        } else {
            state.currentDeckId = null;
        }

        console.log(`Loaded ${state.decks.length} decks from storage`);
    } catch (e) {
        // Handle parse errors or corrupted data
        console.error('Error loading state:', e);
        console.warn('Storage appears corrupted. Starting with empty state.');
        state.decks = [];
        state.currentDeckId = null;
        // Could show a message to user about recovery
    }
}

/**
 * Clear all stored data
 */
function clearStorage() {
    try {
        localStorage.removeItem(STORAGE_KEY);
        state.decks = [];
        state.currentDeckId = null;
        console.log('Storage cleared');
    } catch (e) {
        console.error('Error clearing storage:', e);
    }
}

// ============= SEARCH & FILTERING =============
let searchDebounceTimer = null;

/**
 * Debounced search - waits 300ms after user stops typing
 * Filters cards without mutating underlying data
 * Updates filteredCardIds and re-renders
 */
function debounceSearch(query, delayMs = 300) {
    // Clear existing timer
    if (searchDebounceTimer) {
        clearTimeout(searchDebounceTimer);
    }

    // Set new timer
    searchDebounceTimer = setTimeout(() => {
        performSearch(query);
    }, delayMs);
}

/**
 * Perform search on cards (doesn't mutate state.decks)
 * Updates only view-related state: searchQuery, filteredCardIds
 * Trigger re-render after filtering
 */
function performSearch(query) {
    const deck = getCurrentDeck();
    if (!deck) return;

    // Update search query in state (view state, not data)
    state.searchQuery = query.trim();

    // Filter cards without mutation
    if (state.searchQuery) {
        const lowerQuery = state.searchQuery.toLowerCase();
        state.filteredCardIds = deck.cards
            .filter(card =>
                card.front.toLowerCase().includes(lowerQuery) ||
                card.back.toLowerCase().includes(lowerQuery)
            )
            .map(card => card.id);
    } else {
        // No search query - show all cards
        state.filteredCardIds = deck.cards.map(c => c.id);
    }

    // Re-render with filtered results
    renderCardsList();
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Show accessible toast notification
 * Automatically sent to both visible toast container and screen reader alerts
 */
function showToast(message, type = 'success') {
    // Visible toast notification
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : ''}`;
    toast.textContent = message;
    toast.setAttribute('role', 'alert');
    const toastContainer = document.getElementById('toastContainer');
    toastContainer.appendChild(toast);

    // Screen reader announcement
    const a11yAlerts = document.getElementById('a11yAlerts');
    const alertDiv = document.createElement('div');
    alertDiv.textContent = message;
    alertDiv.className = type === 'error' ? 'error' : 'success';
    a11yAlerts.innerHTML = '';
    a11yAlerts.appendChild(alertDiv);

    setTimeout(() => {
        toast.classList.add('hide');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

/**
 * Show form-specific error messages
 * Displays errors in a dedicated error container with aria-live region
 */
function showFormError(elementId, errors) {
    const errorContainer = document.getElementById(elementId);
    if (!errorContainer) return;

    if (!errors || errors.length === 0) {
        errorContainer.style.display = 'none';
        errorContainer.innerHTML = '';
        return;
    }

    errorContainer.style.display = 'block';
    let errorHtml = '<ul>';
    errors.forEach(error => {
        errorHtml += `<li>${escapeHtml(error)}</li>`;
    });
    errorHtml += '</ul>';
    errorContainer.innerHTML = errorHtml;
    
    // Announce to screen readers
    const a11yAlerts = document.getElementById('a11yAlerts');
    a11yAlerts.textContent = errors.join('. ') + '.';
}

/**
 * Escape HTML to prevent XSS
 */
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

/**
 * Validate deck name
 * Returns array of error messages (empty if valid)
 */
function validateDeckName(name) {
    const errors = [];
    if (!name || name.length === 0) {
        errors.push('Deck name is required');
    }
    if (name.length > 100) {
        errors.push('Deck name must be 100 characters or less');
    }
    return errors;
}

/**
 * Validate card content
 * Returns array of error messages (empty if valid)
 */
function validateCard(front, back) {
    const errors = [];
    if (!front || front.length === 0) {
        errors.push('Card front (question) is required');
    }
    if (!back || back.length === 0) {
        errors.push('Card back (answer) is required');
    }
    if (front && front.length > 5000) {
        errors.push('Card front must be 5000 characters or less');
    }
    if (back && back.length > 5000) {
        errors.push('Card back must be 5000 characters or less');
    }
    return errors;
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
    document.getElementById('cardSearch').value = '';
    
    // Initialize filteredCardIds to show all cards (no search active)
    const deck = getCurrentDeck();
    if (deck) {
        state.filteredCardIds = deck.cards.map(c => c.id);
    } else {
        state.filteredCardIds = [];
    }
    
    renderDeckDetail();
    renderDecksList();
    saveState();  // Save the new active deck selection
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
    const noSearchResults = document.getElementById('noSearchResults');
    const searchResultsMessage = document.getElementById('searchResultsMessage');

    if (!deck || deck.cards.length === 0) {
        cardsList.innerHTML = '';
        noSearchResults.style.display = 'none';
        searchResultInfo.style.display = 'none';
        cardsList.innerHTML = `
            <div class="empty-state" role="status">
                <div class="empty-state-icon" aria-hidden="true">🗂️</div>
                <h4>No cards yet</h4>
                <p>Switch to the "Add Card" tab to create your first card!</p>
            </div>
        `;
        return;
    }

    // Use pre-filtered cards from state.filteredCardIds (set by search)
    // If no search active, filteredCardIds contains all card IDs
    let cardsToDisplay = deck.cards.filter(card =>
        state.filteredCardIds.includes(card.id)
    );

    // Handle empty search results
    if (state.searchQuery.trim() && cardsToDisplay.length === 0) {
        cardsList.innerHTML = '';
        noSearchResults.style.display = 'block';
        searchResultInfo.style.display = 'none';
        searchResultsMessage.textContent = `No cards match "${escapeHtml(state.searchQuery)}". Try different keywords.`;
        return;
    }

    noSearchResults.style.display = 'none';

    // Show search result count if search is active
    if (state.searchQuery.trim()) {
        searchResultInfo.style.display = 'block';
        searchResultInfo.textContent = `Search: "${escapeHtml(state.searchQuery)}" (${cardsToDisplay.length} of ${deck.cards.length})`;
    } else {
        searchResultInfo.style.display = 'none';
    }

    // Render cards
    cardsList.innerHTML = cardsToDisplay.map((card, index) => `
        <div class="card-item" data-card-id="${card.id}">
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
    showFormError('deckFormErrors', []);
    openModal('deckModal');
}

function openEditDeckModal(deckId) {
    const deck = state.decks.find(d => d.id === deckId);
    if (!deck) return;

    state.editingDeckId = deckId;
    document.getElementById('deckModalTitle').textContent = 'Edit Deck';
    document.getElementById('deckName').value = deck.name;
    document.getElementById('deckDescription').value = deck.description || '';
    showFormError('deckFormErrors', []);
    openModal('deckModal');
}

function saveDeck() {
    const name = document.getElementById('deckName').value.trim();
    const description = document.getElementById('deckDescription').value.trim();

    // Validate
    const errors = validateDeckName(name);
    showFormError('deckFormErrors', errors);
    if (errors.length > 0) {
        document.getElementById('deckName').focus();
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
    showFormError('cardFormErrors', []);
    openModal('cardModal');
}

function saveCard() {
    const front = document.getElementById('editCardFront').value.trim();
    const back = document.getElementById('editCardBack').value.trim();

    // Validate
    const errors = validateCard(front, back);
    showFormError('cardFormErrors', errors);
    if (errors.length > 0) {
        document.getElementById('editCardFront').focus();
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
    const errors = [];

    if (!jsonStr || jsonStr.trim().length === 0) {
        errors.push('Please paste JSON data to import');
        showFormError('importFormErrors', errors);
        return;
    }

    try {
        const imported = JSON.parse(jsonStr);
        
        if (!Array.isArray(imported)) {
            errors.push('JSON must be an array of decks');
            throw new Error('Invalid format');
        }

        if (imported.length === 0) {
            errors.push('The imported data contains no decks');
            throw new Error('Empty data');
        }

        state.decks = imported;
        saveState();
        renderDecksList();
        showFormError('importFormErrors', []);
        showToast(`Imported ${imported.length} deck(s) successfully`);
        closeModal('importModal');
    } catch (e) {
        if (errors.length === 0) {
            errors.push('Invalid JSON format. Make sure the data is valid JSON.');
        }
        showFormError('importFormErrors', errors);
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

        // Validate inline card form
        const errors = validateCard(front, back);
        if (errors.length > 0) {
            showToast(errors[0], 'error');
            document.getElementById('cardFront').focus();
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
        document.getElementById('cardFront').focus();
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

    // Search functionality with debouncing
    const cardSearch = document.getElementById('cardSearch');
    const clearSearchBtn = document.getElementById('clearSearchBtn');

    cardSearch.addEventListener('input', (e) => {
        // Use debounced search - waits 300ms after user stops typing
        debounceSearch(e.target.value, 300);
    });

    clearSearchBtn.addEventListener('click', () => {
        // Clear search and reset to show all cards
        cardSearch.value = '';
        performSearch('');  // Performs search with empty string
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
