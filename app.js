class ChromiumBrowser {
    constructor() {
        this.tabs = new Map();
        this.activeTab = 'tab-1';
        this.tabCounter = 1;
        this.history = [];
        this.bookmarks = [];
        this.settings = {
            theme: 'auto',
            searchEngine: 'google',
            homepage: 'https://www.google.com'
        };
        
        // Default data from JSON
        this.defaultBookmarks = [
            {"title": "Google", "url": "https://www.google.com"},
            {"title": "GitHub", "url": "https://github.com"},
            {"title": "Stack Overflow", "url": "https://stackoverflow.com"},
            {"title": "MDN Web Docs", "url": "https://developer.mozilla.org"},
            {"title": "W3Schools", "url": "https://www.w3schools.com"}
        ];
        
        this.searchEngines = {
            google: "https://www.google.com/search?q=",
            bing: "https://www.bing.com/search?q=",
            duckduckgo: "https://duckduckgo.com/?q="
        };
        
        this.init();
    }
    
    init() {
        this.loadSettings();
        this.initializeDefaultTab();
        this.setupEventListeners();
        this.setupKeyboardShortcuts();
        this.loadBookmarks();
        this.loadHistory();
        this.updateStartPage();
    }
    
    loadSettings() {
        try {
            const savedSettings = localStorage.getItem('browser-settings');
            if (savedSettings) {
                this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
            }
        } catch (e) {
            console.warn('Failed to load settings:', e);
        }
        this.applyTheme();
    }
    
    saveSettings() {
        try {
            localStorage.setItem('browser-settings', JSON.stringify(this.settings));
        } catch (e) {
            console.warn('Failed to save settings:', e);
        }
    }
    
    applyTheme() {
        const theme = this.settings.theme;
        if (theme === 'auto') {
            document.documentElement.removeAttribute('data-color-scheme');
        } else {
            document.documentElement.setAttribute('data-color-scheme', theme);
        }
    }
    
    initializeDefaultTab() {
        this.tabs.set('tab-1', {
            id: 'tab-1',
            title: 'New Tab',
            url: '',
            canGoBack: false,
            canGoForward: false,
            history: []
        });
    }
    
    setupEventListeners() {
        // Tab controls
        const newTabBtn = document.getElementById('newTabBtn');
        if (newTabBtn) {
            newTabBtn.addEventListener('click', () => this.createNewTab());
        }
        
        // Delegate event handling for tabs
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('tab-close')) {
                e.stopPropagation();
                const tabId = e.target.closest('.tab').dataset.tabId;
                this.closeTab(tabId);
            } else if (e.target.closest('.tab')) {
                const tabId = e.target.closest('.tab').dataset.tabId;
                this.switchToTab(tabId);
            }
        });
        
        // Navigation controls
        const backBtn = document.getElementById('backBtn');
        const forwardBtn = document.getElementById('forwardBtn');
        const refreshBtn = document.getElementById('refreshBtn');
        
        if (backBtn) backBtn.addEventListener('click', () => this.goBack());
        if (forwardBtn) forwardBtn.addEventListener('click', () => this.goForward());
        if (refreshBtn) refreshBtn.addEventListener('click', () => this.refresh());
        
        // Omnibox
        const omnibox = document.getElementById('omnibox');
        if (omnibox) {
            omnibox.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.navigateToUrl(omnibox.value);
                }
            });
            omnibox.addEventListener('input', (e) => this.showSuggestions(e.target.value));
            omnibox.addEventListener('focus', () => {
                omnibox.select();
            });
        }
        
        // Start page search
        this.setupStartPageSearch();
        
        // Menu buttons
        const bookmarkBtn = document.getElementById('bookmarkBtn');
        const menuBtn = document.getElementById('menuBtn');
        
        if (bookmarkBtn) {
            bookmarkBtn.addEventListener('click', () => this.toggleBookmark());
        }
        if (menuBtn) {
            menuBtn.addEventListener('click', () => this.showSettings());
        }
        
        // Voice search (placeholder)
        const voiceSearchBtn = document.getElementById('voiceSearchBtn');
        if (voiceSearchBtn) {
            voiceSearchBtn.addEventListener('click', () => {
                this.showToast('Voice search is not available in this demo');
            });
        }
        
        // Modal controls
        const closeSettingsBtn = document.getElementById('closeSettingsBtn');
        const closeBookmarksBtn = document.getElementById('closeBookmarksBtn');
        
        if (closeSettingsBtn) {
            closeSettingsBtn.addEventListener('click', () => this.hideSettings());
        }
        if (closeBookmarksBtn) {
            closeBookmarksBtn.addEventListener('click', () => this.hideBookmarks());
        }
        
        // Settings
        const themeSelect = document.getElementById('themeSelect');
        const searchEngineSelect = document.getElementById('searchEngineSelect');
        const homepageInput = document.getElementById('homepageInput');
        
        if (themeSelect) {
            themeSelect.addEventListener('change', (e) => {
                this.settings.theme = e.target.value;
                this.saveSettings();
                this.applyTheme();
            });
        }
        
        if (searchEngineSelect) {
            searchEngineSelect.addEventListener('change', (e) => {
                this.settings.searchEngine = e.target.value;
                this.saveSettings();
            });
        }
        
        if (homepageInput) {
            homepageInput.addEventListener('change', (e) => {
                this.settings.homepage = e.target.value;
                this.saveSettings();
            });
        }
        
        // Bookmark manager
        const addBookmarkBtn = document.getElementById('addBookmarkBtn');
        const clearBookmarksBtn = document.getElementById('clearBookmarksBtn');
        
        if (addBookmarkBtn) {
            addBookmarkBtn.addEventListener('click', () => this.showAddBookmarkDialog());
        }
        if (clearBookmarksBtn) {
            clearBookmarksBtn.addEventListener('click', () => this.clearBookmarks());
        }
        
        // Click outside to close suggestions
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.address-bar-container')) {
                this.hideSuggestions();
            }
        });
        
        // Modal background click to close
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.classList.add('hidden');
            }
        });
    }
    
    setupStartPageSearch() {
        // Set up search for existing start page
        const startSearch = document.getElementById('startSearch');
        const startSearchBtn = document.getElementById('startSearchBtn');
        
        if (startSearch) {
            startSearch.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.navigateToUrl(startSearch.value);
                }
            });
        }
        
        if (startSearchBtn) {
            startSearchBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const searchInput = document.getElementById('startSearch');
                if (searchInput) {
                    this.navigateToUrl(searchInput.value);
                }
            });
        }
    }
    
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case 't':
                        e.preventDefault();
                        this.createNewTab();
                        break;
                    case 'w':
                        e.preventDefault();
                        this.closeTab(this.activeTab);
                        break;
                    case 'r':
                        e.preventDefault();
                        this.refresh();
                        break;
                    case 'l':
                        e.preventDefault();
                        const omnibox = document.getElementById('omnibox');
                        if (omnibox) omnibox.focus();
                        break;
                    case 'd':
                        e.preventDefault();
                        this.toggleBookmark();
                        break;
                }
            }
            
            // Tab switching with Ctrl+Number
            if ((e.ctrlKey || e.metaKey) && e.key >= '1' && e.key <= '9') {
                e.preventDefault();
                const tabIndex = parseInt(e.key) - 1;
                const tabIds = Array.from(this.tabs.keys());
                if (tabIds[tabIndex]) {
                    this.switchToTab(tabIds[tabIndex]);
                }
            }
        });
    }
    
    createNewTab() {
        this.tabCounter++;
        const newTabId = `tab-${this.tabCounter}`;
        
        this.tabs.set(newTabId, {
            id: newTabId,
            title: 'New Tab',
            url: '',
            canGoBack: false,
            canGoForward: false,
            history: []
        });
        
        this.createTabElement(newTabId);
        this.createTabContent(newTabId);
        this.switchToTab(newTabId);
    }
    
    createTabElement(tabId) {
        const tabsContainer = document.getElementById('tabsContainer');
        if (!tabsContainer) return;
        
        const tabElement = document.createElement('div');
        tabElement.className = 'tab';
        tabElement.dataset.tabId = tabId;
        
        tabElement.innerHTML = `
            <div class="tab-icon">
                <img src="https://pplx-res.cloudinary.com/image/upload/v1755329961/pplx_project_search_images/b5f1dda03f566469c97d7e63b9d4380dc144291b.png" alt="Chromium" width="16" height="16">
            </div>
            <div class="tab-title">New Tab</div>
            <button class="tab-close" aria-label="Close tab">×</button>
        `;
        
        tabsContainer.appendChild(tabElement);
    }
    
    createTabContent(tabId) {
        const contentContainer = document.getElementById('contentContainer');
        if (!contentContainer) return;
        
        const tabContent = document.createElement('div');
        tabContent.className = 'tab-content';
        tabContent.dataset.tabId = tabId;
        
        tabContent.innerHTML = `
            <div class="start-page" id="startPage-${tabId}">
                <div class="start-page-header">
                    <img src="https://pplx-res.cloudinary.com/image/upload/v1755329961/pplx_project_search_images/b5f1dda03f566469c97d7e63b9d4380dc144291b.png" alt="Chromium" class="start-logo">
                    <h1>Welcome to Chromium Browser</h1>
                </div>
                
                <div class="search-section">
                    <div class="search-container">
                        <input type="text" class="start-search" id="startSearch-${tabId}" placeholder="Search the web">
                        <button class="search-btn" id="startSearchBtn-${tabId}">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="11" cy="11" r="8"></circle>
                                <path d="m21 21-4.35-4.35"></path>
                            </svg>
                        </button>
                    </div>
                </div>

                <div class="quick-links">
                    <h2>Quick Links</h2>
                    <div class="bookmarks-grid" id="bookmarksGrid-${tabId}">
                        <!-- Bookmarks will be populated -->
                    </div>
                </div>

                <div class="recently-visited">
                    <h2>Recently Visited</h2>
                    <div class="history-list" id="historyList-${tabId}">
                        <!-- History will be populated -->
                    </div>
                </div>
            </div>
            
            <iframe class="content-frame hidden" id="contentFrame-${tabId}" sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"></iframe>
        `;
        
        contentContainer.appendChild(tabContent);
        
        // Add event listeners for this tab's search
        const startSearch = document.getElementById(`startSearch-${tabId}`);
        const searchBtn = document.getElementById(`startSearchBtn-${tabId}`);
        
        if (startSearch) {
            startSearch.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.navigateToUrl(startSearch.value);
                }
            });
        }
        
        if (searchBtn) {
            searchBtn.addEventListener('click', (e) => {
                e.preventDefault();
                if (startSearch) {
                    this.navigateToUrl(startSearch.value);
                }
            });
        }
        
        this.updateBookmarksGrid(tabId);
        this.updateHistoryList(tabId);
    }
    
    switchToTab(tabId) {
        if (!this.tabs.has(tabId)) return;
        
        // Remove active class from all tabs
        document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.remove('active');
        });
        
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        
        // Add active class to selected tab
        const selectedTab = document.querySelector(`[data-tab-id="${tabId}"]`);
        const selectedContent = document.querySelector(`.tab-content[data-tab-id="${tabId}"]`);
        
        if (selectedTab) selectedTab.classList.add('active');
        if (selectedContent) selectedContent.classList.add('active');
        
        this.activeTab = tabId;
        this.updateNavigationState();
        this.updateAddressBar();
    }
    
    closeTab(tabId) {
        if (this.tabs.size === 1) return; // Don't close the last tab
        
        this.tabs.delete(tabId);
        
        // Remove DOM elements
        const tabElement = document.querySelector(`[data-tab-id="${tabId}"]`);
        const contentElement = document.querySelector(`.tab-content[data-tab-id="${tabId}"]`);
        
        if (tabElement) tabElement.remove();
        if (contentElement) contentElement.remove();
        
        // If closing active tab, switch to another tab
        if (this.activeTab === tabId) {
            const remainingTabs = Array.from(this.tabs.keys());
            if (remainingTabs.length > 0) {
                this.switchToTab(remainingTabs[0]);
            }
        }
    }
    
    navigateToUrl(input) {
        if (!input || !input.trim()) return;
        
        let url = input.trim();
        
        // Check if it's a search query or URL
        if (this.isUrl(url)) {
            if (!url.startsWith('http://') && !url.startsWith('https://')) {
                url = 'https://' + url;
            }
        } else {
            // It's a search query
            const searchEngine = this.searchEngines[this.settings.searchEngine] || this.searchEngines.google;
            url = searchEngine + encodeURIComponent(url);
        }
        
        this.loadUrl(url);
    }
    
    isUrl(input) {
        const urlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/i;
        const domainPattern = /^[\da-z\.-]+\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/i;
        return urlPattern.test(input) || domainPattern.test(input);
    }
    
    loadUrl(url) {
        const currentTab = this.tabs.get(this.activeTab);
        if (!currentTab) return;
        
        const iframe = document.getElementById(`contentFrame-${this.activeTab}`);
        const startPage = document.querySelector(`#startPage-${this.activeTab}`) || 
                         document.querySelector(`#startPage`);
        
        if (!iframe) return;
        
        // Show loading
        this.showLoading();
        
        // Hide start page and show iframe
        if (startPage) startPage.classList.add('hidden');
        iframe.classList.remove('hidden');
        
        // Update tab data
        currentTab.url = url;
        currentTab.history.push(url);
        
        // Extract domain for title
        try {
            const urlObj = new URL(url);
            const domain = urlObj.hostname.replace('www.', '');
            currentTab.title = domain;
            this.updateTabTitle(this.activeTab, domain);
        } catch (e) {
            currentTab.title = 'Loading...';
            this.updateTabTitle(this.activeTab, 'Loading...');
        }
        
        // Load URL in iframe
        iframe.src = url;
        
        // Handle iframe load events
        iframe.onload = () => {
            this.hideLoading();
            this.addToHistory(url, currentTab.title);
            this.updateNavigationState();
            this.updateAddressBar();
        };
        
        iframe.onerror = () => {
            this.hideLoading();
            this.showError('Failed to load page');
        };
        
        // Update navigation state
        currentTab.canGoBack = currentTab.history.length > 1;
        this.updateNavigationState();
        this.updateAddressBar();
    }
    
    updateTabTitle(tabId, title) {
        const tabElement = document.querySelector(`[data-tab-id="${tabId}"] .tab-title`);
        if (tabElement) {
            tabElement.textContent = title;
        }
    }
    
    goBack() {
        const currentTab = this.tabs.get(this.activeTab);
        if (currentTab && currentTab.canGoBack) {
            // Simple implementation - in a real browser this would be more complex
            try {
                window.history.back();
            } catch (e) {
                console.warn('Cannot go back:', e);
            }
        }
    }
    
    goForward() {
        const currentTab = this.tabs.get(this.activeTab);
        if (currentTab && currentTab.canGoForward) {
            try {
                window.history.forward();
            } catch (e) {
                console.warn('Cannot go forward:', e);
            }
        }
    }
    
    refresh() {
        const currentTab = this.tabs.get(this.activeTab);
        if (currentTab && currentTab.url) {
            this.loadUrl(currentTab.url);
        } else {
            // Refresh the current page
            window.location.reload();
        }
    }
    
    updateNavigationState() {
        const currentTab = this.tabs.get(this.activeTab);
        const backBtn = document.getElementById('backBtn');
        const forwardBtn = document.getElementById('forwardBtn');
        
        if (backBtn && currentTab) {
            backBtn.disabled = !currentTab.canGoBack;
        }
        if (forwardBtn && currentTab) {
            forwardBtn.disabled = !currentTab.canGoForward;
        }
    }
    
    updateAddressBar() {
        const currentTab = this.tabs.get(this.activeTab);
        const omnibox = document.getElementById('omnibox');
        if (omnibox && currentTab) {
            omnibox.value = currentTab.url || '';
        }
    }
    
    showSuggestions(query) {
        if (!query || !query.trim()) {
            this.hideSuggestions();
            return;
        }
        
        const suggestions = this.getSuggestions(query);
        const dropdown = document.getElementById('suggestionsDropdown');
        
        if (!dropdown || suggestions.length === 0) {
            this.hideSuggestions();
            return;
        }
        
        dropdown.innerHTML = suggestions.map(suggestion => `
            <div class="suggestion-item" data-url="${suggestion.url}">
                <div class="suggestion-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="11" cy="11" r="8"></circle>
                        <path d="m21 21-4.35-4.35"></path>
                    </svg>
                </div>
                <div class="suggestion-text">${suggestion.text}</div>
            </div>
        `).join('');
        
        dropdown.classList.add('visible');
        
        // Add click handlers
        dropdown.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                this.navigateToUrl(item.dataset.url);
                this.hideSuggestions();
            });
        });
    }
    
    getSuggestions(query) {
        const suggestions = [];
        
        // Add search suggestion
        suggestions.push({
            text: `Search for "${query}"`,
            url: query
        });
        
        // Add bookmark suggestions
        this.bookmarks.forEach(bookmark => {
            if (bookmark.title.toLowerCase().includes(query.toLowerCase()) ||
                bookmark.url.toLowerCase().includes(query.toLowerCase())) {
                suggestions.push({
                    text: bookmark.title,
                    url: bookmark.url
                });
            }
        });
        
        // Add history suggestions
        this.history.slice(-5).forEach(item => {
            if (item.title.toLowerCase().includes(query.toLowerCase()) ||
                item.url.toLowerCase().includes(query.toLowerCase())) {
                suggestions.push({
                    text: item.title,
                    url: item.url
                });
            }
        });
        
        return suggestions.slice(0, 8); // Limit suggestions
    }
    
    hideSuggestions() {
        const dropdown = document.getElementById('suggestionsDropdown');
        if (dropdown) {
            dropdown.classList.remove('visible');
        }
    }
    
    toggleBookmark() {
        const currentTab = this.tabs.get(this.activeTab);
        if (!currentTab || !currentTab.url) {
            this.showToast('No page to bookmark');
            return;
        }
        
        const existingIndex = this.bookmarks.findIndex(b => b.url === currentTab.url);
        const bookmarkBtn = document.getElementById('bookmarkBtn');
        
        if (existingIndex !== -1) {
            // Remove bookmark
            this.bookmarks.splice(existingIndex, 1);
            this.showToast('Bookmark removed');
            if (bookmarkBtn) bookmarkBtn.classList.remove('bookmarked');
        } else {
            // Add bookmark
            this.bookmarks.push({
                title: currentTab.title || 'Untitled',
                url: currentTab.url
            });
            this.showToast('Bookmark added');
            if (bookmarkBtn) bookmarkBtn.classList.add('bookmarked');
        }
        
        this.saveBookmarks();
        this.updateAllBookmarksGrids();
    }
    
    loadBookmarks() {
        try {
            const savedBookmarks = localStorage.getItem('browser-bookmarks');
            if (savedBookmarks) {
                this.bookmarks = JSON.parse(savedBookmarks);
            } else {
                // Load default bookmarks
                this.bookmarks = [...this.defaultBookmarks];
                this.saveBookmarks();
            }
        } catch (e) {
            console.warn('Failed to load bookmarks:', e);
            this.bookmarks = [...this.defaultBookmarks];
        }
    }
    
    saveBookmarks() {
        try {
            localStorage.setItem('browser-bookmarks', JSON.stringify(this.bookmarks));
        } catch (e) {
            console.warn('Failed to save bookmarks:', e);
        }
    }
    
    addToHistory(url, title) {
        const historyItem = {
            url,
            title,
            timestamp: Date.now()
        };
        
        // Remove duplicate entries
        this.history = this.history.filter(item => item.url !== url);
        this.history.unshift(historyItem);
        
        // Keep only last 50 items
        this.history = this.history.slice(0, 50);
        
        this.saveHistory();
        this.updateAllHistoryLists();
    }
    
    loadHistory() {
        try {
            const savedHistory = localStorage.getItem('browser-history');
            if (savedHistory) {
                this.history = JSON.parse(savedHistory);
            }
        } catch (e) {
            console.warn('Failed to load history:', e);
        }
    }
    
    saveHistory() {
        try {
            localStorage.setItem('browser-history', JSON.stringify(this.history));
        } catch (e) {
            console.warn('Failed to save history:', e);
        }
    }
    
    updateStartPage() {
        this.updateAllBookmarksGrids();
        this.updateAllHistoryLists();
    }
    
    updateAllBookmarksGrids() {
        document.querySelectorAll('[id^="bookmarksGrid"]').forEach(grid => {
            this.updateBookmarksGridElement(grid);
        });
    }
    
    updateBookmarksGrid(tabId) {
        const grid = document.getElementById(`bookmarksGrid-${tabId}`) || 
                    document.getElementById('bookmarksGrid');
        if (grid) {
            this.updateBookmarksGridElement(grid);
        }
    }
    
    updateBookmarksGridElement(grid) {
        if (!grid) return;
        
        grid.innerHTML = this.bookmarks.map(bookmark => {
            const initial = bookmark.title.charAt(0).toUpperCase();
            return `
                <div class="bookmark-item" data-url="${bookmark.url}">
                    <div class="bookmark-icon">${initial}</div>
                    <div class="bookmark-title">${bookmark.title}</div>
                </div>
            `;
        }).join('');
        
        // Add click handlers
        grid.querySelectorAll('.bookmark-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateToUrl(item.dataset.url);
            });
        });
    }
    
    updateAllHistoryLists() {
        document.querySelectorAll('[id^="historyList"]').forEach(list => {
            this.updateHistoryListElement(list);
        });
    }
    
    updateHistoryList(tabId) {
        const historyList = document.getElementById(`historyList-${tabId}`) || 
                          document.getElementById('historyList');
        if (historyList) {
            this.updateHistoryListElement(historyList);
        }
    }
    
    updateHistoryListElement(historyList) {
        if (!historyList) return;
        
        const recentHistory = this.history.slice(0, 5);
        historyList.innerHTML = recentHistory.map(item => `
            <div class="history-item" data-url="${item.url}">
                <div class="history-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12,6 12,12 16,14"></polyline>
                    </svg>
                </div>
                <div class="history-details">
                    <div class="history-title">${item.title}</div>
                    <div class="history-url">${item.url}</div>
                </div>
            </div>
        `).join('');
        
        // Add click handlers
        historyList.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateToUrl(item.dataset.url);
            });
        });
    }
    
    showSettings() {
        const modal = document.getElementById('settingsModal');
        if (!modal) return;
        
        // Populate current settings
        const themeSelect = document.getElementById('themeSelect');
        const searchEngineSelect = document.getElementById('searchEngineSelect');
        const homepageInput = document.getElementById('homepageInput');
        
        if (themeSelect) themeSelect.value = this.settings.theme;
        if (searchEngineSelect) searchEngineSelect.value = this.settings.searchEngine;
        if (homepageInput) homepageInput.value = this.settings.homepage;
        
        modal.classList.remove('hidden');
    }
    
    hideSettings() {
        const modal = document.getElementById('settingsModal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }
    
    showAddBookmarkDialog() {
        const title = prompt('Bookmark title:', 'New Bookmark');
        const url = prompt('Bookmark URL:', 'https://');
        
        if (title && url) {
            this.bookmarks.push({ title, url });
            this.saveBookmarks();
            this.updateAllBookmarksGrids();
            this.updateBookmarksList();
        }
    }
    
    clearBookmarks() {
        if (confirm('Are you sure you want to clear all bookmarks?')) {
            this.bookmarks = [];
            this.saveBookmarks();
            this.updateAllBookmarksGrids();
            this.updateBookmarksList();
        }
    }
    
    hideBookmarks() {
        const modal = document.getElementById('bookmarksModal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }
    
    updateBookmarksList() {
        const bookmarksList = document.getElementById('bookmarksList');
        if (!bookmarksList) return;
        
        bookmarksList.innerHTML = this.bookmarks.map((bookmark, index) => `
            <div class="bookmark-list-item">
                <div class="bookmark-info">
                    <div class="bookmark-name">${bookmark.title}</div>
                    <div class="bookmark-url">${bookmark.url}</div>
                </div>
                <div class="bookmark-actions-item">
                    <button class="btn bookmark-btn btn--sm btn--secondary" onclick="browser.editBookmark(${index})">Edit</button>
                    <button class="btn bookmark-btn btn--sm btn--outline" onclick="browser.deleteBookmark(${index})">Delete</button>
                </div>
            </div>
        `).join('');
    }
    
    editBookmark(index) {
        const bookmark = this.bookmarks[index];
        if (!bookmark) return;
        
        const newTitle = prompt('Edit title:', bookmark.title);
        const newUrl = prompt('Edit URL:', bookmark.url);
        
        if (newTitle && newUrl) {
            this.bookmarks[index] = { title: newTitle, url: newUrl };
            this.saveBookmarks();
            this.updateAllBookmarksGrids();
            this.updateBookmarksList();
        }
    }
    
    deleteBookmark(index) {
        if (confirm('Delete this bookmark?')) {
            this.bookmarks.splice(index, 1);
            this.saveBookmarks();
            this.updateAllBookmarksGrids();
            this.updateBookmarksList();
        }
    }
    
    showLoading() {
        const loadingBar = document.getElementById('loadingBar');
        if (!loadingBar) return;
        
        const progress = loadingBar.querySelector('.loading-progress');
        
        loadingBar.classList.add('visible');
        if (progress) progress.style.width = '0%';
        
        // Simulate loading progress
        let width = 0;
        const interval = setInterval(() => {
            width += Math.random() * 30;
            if (width >= 90) {
                clearInterval(interval);
                width = 90;
            }
            if (progress) progress.style.width = width + '%';
        }, 200);
        
        this.loadingInterval = interval;
    }
    
    hideLoading() {
        const loadingBar = document.getElementById('loadingBar');
        if (!loadingBar) return;
        
        const progress = loadingBar.querySelector('.loading-progress');
        
        if (this.loadingInterval) {
            clearInterval(this.loadingInterval);
        }
        
        if (progress) progress.style.width = '100%';
        setTimeout(() => {
            loadingBar.classList.remove('visible');
            if (progress) progress.style.width = '0%';
        }, 200);
    }
    
    showError(message) {
        this.showToast('Error: ' + message);
    }
    
    showToast(message) {
        // Simple toast implementation
        const toast = document.createElement('div');
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: var(--color-primary);
            color: var(--color-btn-primary-text);
            padding: 12px 20px;
            border-radius: 8px;
            z-index: 3000;
            font-size: 14px;
            box-shadow: var(--shadow-lg);
            transition: all 0.3s ease;
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(20px)';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }
}

// Initialize the browser when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.browser = new ChromiumBrowser();
});

// Handle page visibility change to pause/resume functionality
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        // Page is hidden, can pause timers etc.
    } else {
        // Page is visible, resume functionality
    }
});