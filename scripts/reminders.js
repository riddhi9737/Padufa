/**
 * Reminder Manager for PDUFA Dashboard
 * Handles PDUFA date reminders and notifications
 */

class ReminderManager {
    constructor(dashboardInstance) {
        this.dashboard = dashboardInstance;
        this.reminderKey = 'pdufa_reminders';
        this.checkInterval = null;
        this.notificationQueue = [];
        this.init();
    }
    
    /**
     * Initialize reminder manager
     */
    init() {
        this.loadReminderSettings();
        this.requestNotificationPermission();
        this.startDailyCheck();
        this.bindReminderEvents();
    }
    
    /**
     * Load reminder settings from storage
     */
    loadReminderSettings() {
        try {
            const stored = localStorage.getItem(this.reminderKey);
            this.settings = stored ? JSON.parse(stored) : {
                enabled: true,
                dailyCheck: true,
                advanceNotice: [1, 7, 30], // Days before PDUFA date
                lastCheck: null,
                dismissedReminders: []
            };
        } catch (error) {
            console.error('Error loading reminder settings:', error);
            this.settings = {
                enabled: true,
                dailyCheck: true,
                advanceNotice: [1, 7, 30],
                lastCheck: null,
                dismissedReminders: []
            };
        }
    }
    
    /**
     * Save reminder settings to storage
     */
    saveReminderSettings() {
        try {
            localStorage.setItem(this.reminderKey, JSON.stringify(this.settings));
        } catch (error) {
            console.error('Error saving reminder settings:', error);
        }
    }
    
    /**
     * Request notification permission from user
     */
    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    this.showToast('Notifications enabled for PDUFA reminders', 'success');
                }
            });
        }
    }
    
    /**
     * Start daily reminder check
     */
    startDailyCheck() {
        if (!this.settings.dailyCheck) return;
        
        // Check immediately if last check was not today
        const today = new Date().toDateString();
        if (this.settings.lastCheck !== today) {
            this.checkDailyReminders();
        }
        
        // Set up daily check at 9 AM
        const now = new Date();
        const nextCheck = new Date();
        nextCheck.setHours(9, 0, 0, 0);
        
        // If it's already past 9 AM today, schedule for tomorrow
        if (now.getHours() >= 9) {
            nextCheck.setDate(nextCheck.getDate() + 1);
        }
        
        const timeUntilNextCheck = nextCheck.getTime() - now.getTime();
        
        setTimeout(() => {
            this.checkDailyReminders();
            
            // Set up recurring daily check
            this.checkInterval = setInterval(() => {
                this.checkDailyReminders();
            }, 24 * 60 * 60 * 1000); // 24 hours
            
        }, timeUntilNextCheck);
    }
    
    /**
     * Check for daily reminders
     */
    checkDailyReminders() {
        if (!this.settings.enabled || !this.dashboard.dataManager) return;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const allDrugs = this.dashboard.dataManager.getAllDrugs();
        const reminders = [];
        
        allDrugs.forEach(drug => {
            if (!drug.pdufaDate || drug.status) return; // Skip if no date or already has status
            
            const pdufaDate = new Date(drug.pdufaDate);
            pdufaDate.setHours(0, 0, 0, 0);
            
            const diffTime = pdufaDate.getTime() - today.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            // Check if this drug needs a reminder
            this.settings.advanceNotice.forEach(noticeDays => {
                if (diffDays === noticeDays || (diffDays === 0 && noticeDays === 0)) {
                    const reminderId = `${drug.id}-${noticeDays}`;
                    
                    if (!this.settings.dismissedReminders.includes(reminderId)) {
                        reminders.push({
                            id: reminderId,
                            drug: drug,
                            daysUntil: diffDays,
                            type: diffDays === 0 ? 'due-today' : 'advance-notice'
                        });
                    }
                }
            });
        });
        
        if (reminders.length > 0) {
            this.showReminderNotifications(reminders);
        }
        
        this.settings.lastCheck = today.toDateString();
        this.saveReminderSettings();
    }
    
    /**
     * Show reminder notifications
     */
    showReminderNotifications(reminders) {
        reminders.forEach(reminder => {
            this.showReminderModal(reminder);
            this.showBrowserNotification(reminder);
        });
    }
    
    /**
     * Show reminder modal
     */
    showReminderModal(reminder) {
        const modal = document.getElementById('reminder-modal');
        const content = document.getElementById('reminder-content');
        
        if (!modal || !content) {
            this.createReminderModal();
            return this.showReminderModal(reminder);
        }
        
        const drug = reminder.drug;
        const daysText = reminder.daysUntil === 0 ? 'today' : 
                        reminder.daysUntil === 1 ? 'tomorrow' : 
                        `in ${reminder.daysUntil} days`;
        
        content.innerHTML = `
            <div class="reminder-drug-info">
                <h4>${this.escapeHtml(drug.drugName)}</h4>
                <div class="reminder-details">
                    <div class="reminder-row">
                        <span class="reminder-label">Company:</span>
                        <span class="reminder-value">${this.escapeHtml(drug.companyName)}</span>
                    </div>
                    <div class="reminder-row">
                        <span class="reminder-label">Type:</span>
                        <span class="reminder-value">${drug.type}</span>
                    </div>
                    <div class="reminder-row">
                        <span class="reminder-label">PDUFA Date:</span>
                        <span class="reminder-value">${this.formatDate(drug.pdufaDate)}</span>
                    </div>
                    <div class="reminder-row">
                        <span class="reminder-label">Status:</span>
                        <span class="reminder-value reminder-due">Due ${daysText}</span>
                    </div>
                </div>
                
                <div class="reminder-message">
                    ${reminder.type === 'due-today' ? 
                        '<strong>PDUFA date is today!</strong> Please verify the approval status.' :
                        `<strong>PDUFA date reminder:</strong> This drug is due for review ${daysText}.`
                    }
                </div>
            </div>
        `;
        
        // Store current reminder for action buttons
        modal.dataset.reminderId = reminder.id;
        modal.dataset.drugId = drug.id;
        
        modal.classList.add('active');
        
        // Auto-dismiss after 30 seconds if not due today
        if (reminder.type !== 'due-today') {
            setTimeout(() => {
                if (modal.classList.contains('active')) {
                    this.dismissReminder(reminder.id);
                    modal.classList.remove('active');
                }
            }, 30000);
        }
    }
    
    /**
     * Create reminder modal if it doesn't exist
     */
    createReminderModal() {
        if (document.getElementById('reminder-modal')) return;
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.id = 'reminder-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>PDUFA Date Reminder</h3>
                    <button class="modal-close" id="close-reminder-modal">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="reminder-content" id="reminder-content">
                        <!-- Content will be populated dynamically -->
                    </div>
                    <div class="reminder-actions">
                        <button class="btn btn-success" id="approve-btn">
                            <i class="fas fa-check"></i>
                            Mark as Approved
                        </button>
                        <button class="btn btn-warning" id="crl-btn">
                            <i class="fas fa-exclamation-triangle"></i>
                            Mark as CRL
                        </button>
                        <button class="btn btn-info" id="pending-btn">
                            <i class="fas fa-clock"></i>
                            Mark as Pending
                        </button>
                        <button class="btn btn-secondary" id="dismiss-reminder-btn">
                            <i class="fas fa-times-circle"></i>
                            Dismiss Reminder
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        this.bindReminderModalEvents();
    }
    
    /**
     * Show browser notification
     */
    showBrowserNotification(reminder) {
        if (!('Notification' in window) || Notification.permission !== 'granted') {
            return;
        }
        
        const drug = reminder.drug;
        const title = 'PDUFA Date Reminder';
        const body = reminder.daysUntil === 0 ? 
            `${drug.drugName} PDUFA date is TODAY!` :
            `${drug.drugName} PDUFA date is in ${reminder.daysUntil} day(s)`;
        
        const notification = new Notification(title, {
            body: body,
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: `pdufa-${reminder.id}`,
            requireInteraction: reminder.type === 'due-today',
            data: {
                drugId: drug.id,
                reminderId: reminder.id
            }
        });
        
        notification.onclick = () => {
            window.focus();
            this.showReminderModal(reminder);
            notification.close();
        };
        
        // Auto-close after 10 seconds for advance notices
        if (reminder.type !== 'due-today') {
            setTimeout(() => {
                notification.close();
            }, 10000);
        }
    }
    
    /**
     * Bind reminder modal events
     */
    bindReminderModalEvents() {
        const modal = document.getElementById('reminder-modal');
        if (!modal) return;
        
        // Close modal events
        modal.querySelector('#close-reminder-modal').addEventListener('click', () => {
            modal.classList.remove('active');
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
        
        // Status update buttons
        modal.querySelector('#approve-btn').addEventListener('click', () => {
            this.updateDrugStatus('Approved');
        });
        
        modal.querySelector('#crl-btn').addEventListener('click', () => {
            this.updateDrugStatus('CRL');
        });
        
        modal.querySelector('#pending-btn').addEventListener('click', () => {
            this.updateDrugStatus('Pending');
        });
        
        // Dismiss reminder button
        modal.querySelector('#dismiss-reminder-btn').addEventListener('click', () => {
            const reminderId = modal.dataset.reminderId;
            if (reminderId) {
                this.dismissReminder(reminderId);
            }
            modal.classList.remove('active');
        });
    }
    
    /**
     * Update drug status from reminder
     */
    updateDrugStatus(status) {
        const modal = document.getElementById('reminder-modal');
        const drugId = modal.dataset.drugId;
        const reminderId = modal.dataset.reminderId;
        
        if (!drugId || !this.dashboard.dataManager) return;
        
        const notes = `Status updated via PDUFA reminder on ${new Date().toLocaleDateString()}`;
        
        if (this.dashboard.dataManager.updateDrugStatus(drugId, status, notes)) {
            this.dashboard.showSuccessMessage(`Drug status updated to: ${status}`);
            this.dismissReminder(reminderId);
            
            // Refresh results if currently viewing
            if (this.dashboard.currentStep === 'results') {
                this.dashboard.loadResults();
            }
        } else {
            this.dashboard.showErrorMessage('Failed to update drug status');
        }
        
        modal.classList.remove('active');
    }
    
    /**
     * Dismiss a reminder
     */
    dismissReminder(reminderId) {
        if (!this.settings.dismissedReminders.includes(reminderId)) {
            this.settings.dismissedReminders.push(reminderId);
            this.saveReminderSettings();
        }
    }
    
    /**
     * Bind general reminder events
     */
    bindReminderEvents() {
        // Settings button (if exists)
        const settingsBtn = document.getElementById('reminder-settings-btn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                this.showReminderSettings();
            });
        }
        
        // Manual reminder check
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                this.checkDailyReminders();
                this.showToast('Manual reminder check completed', 'info');
            }
        });
    }
    
    /**
     * Show reminder settings modal
     */
    showReminderSettings() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Reminder Settings</h3>
                    <button class="modal-close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="settings-content">
                        <div class="setting-group">
                            <label class="setting-label">
                                <input type="checkbox" id="reminders-enabled" ${this.settings.enabled ? 'checked' : ''}>
                                <span class="checkmark"></span>
                                Enable PDUFA reminders
                            </label>
                        </div>
                        
                        <div class="setting-group">
                            <label class="setting-label">
                                <input type="checkbox" id="daily-check" ${this.settings.dailyCheck ? 'checked' : ''}>
                                <span class="checkmark"></span>
                                Daily automatic check
                            </label>
                        </div>
                        
                        <div class="setting-group">
                            <h4>Advance Notice (days before PDUFA date)</h4>
                            <div class="advance-notice-settings">
                                <label class="setting-label">
                                    <input type="checkbox" value="1" ${this.settings.advanceNotice.includes(1) ? 'checked' : ''}>
                                    <span class="checkmark"></span>
                                    1 day before
                                </label>
                                <label class="setting-label">
                                    <input type="checkbox" value="7" ${this.settings.advanceNotice.includes(7) ? 'checked' : ''}>
                                    <span class="checkmark"></span>
                                    1 week before
                                </label>
                                <label class="setting-label">
                                    <input type="checkbox" value="30" ${this.settings.advanceNotice.includes(30) ? 'checked' : ''}>
                                    <span class="checkmark"></span>
                                    1 month before
                                </label>
                            </div>
                        </div>
                        
                        <div class="setting-group">
                            <h4>Notification Permissions</h4>
                            <div class="notification-status">
                                Status: <span id="notification-status">${this.getNotificationStatus()}</span>
                                <button class="btn btn-sm btn-primary" id="request-permissions">
                                    Request Permissions
                                </button>
                            </div>
                        </div>
                        
                        <div class="setting-group">
                            <button class="btn btn-warning" id="clear-dismissed">
                                <i class="fas fa-refresh"></i>
                                Clear Dismissed Reminders
                            </button>
                            <button class="btn btn-info" id="test-reminder">
                                <i class="fas fa-bell"></i>
                                Test Reminder
                            </button>
                        </div>
                    </div>
                    
                    <div class="modal-footer">
                        <button class="btn btn-secondary close-settings">Cancel</button>
                        <button class="btn btn-primary save-settings">Save Settings</button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        this.bindSettingsEvents(modal);
    }
    
    /**
     * Bind settings modal events
     */
    bindSettingsEvents(modal) {
        // Close events
        modal.querySelector('.modal-close').addEventListener('click', () => {
            document.body.removeChild(modal);
        });
        
        modal.querySelector('.close-settings').addEventListener('click', () => {
            document.body.removeChild(modal);
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        });
        
        // Request permissions
        modal.querySelector('#request-permissions').addEventListener('click', () => {
            this.requestNotificationPermission();
            modal.querySelector('#notification-status').textContent = this.getNotificationStatus();
        });
        
        // Clear dismissed reminders
        modal.querySelector('#clear-dismissed').addEventListener('click', () => {
            this.settings.dismissedReminders = [];
            this.saveReminderSettings();
            this.showToast('Dismissed reminders cleared', 'success');
        });
        
        // Test reminder
        modal.querySelector('#test-reminder').addEventListener('click', () => {
            this.showTestReminder();
        });
        
        // Save settings
        modal.querySelector('.save-settings').addEventListener('click', () => {
            this.saveSettingsFromModal(modal);
            document.body.removeChild(modal);
        });
    }
    
    /**
     * Save settings from modal
     */
    saveSettingsFromModal(modal) {
        this.settings.enabled = modal.querySelector('#reminders-enabled').checked;
        this.settings.dailyCheck = modal.querySelector('#daily-check').checked;
        
        // Update advance notice settings
        const advanceNoticeCheckboxes = modal.querySelectorAll('.advance-notice-settings input[type="checkbox"]');
        this.settings.advanceNotice = [];
        advanceNoticeCheckboxes.forEach(checkbox => {
            if (checkbox.checked) {
                this.settings.advanceNotice.push(parseInt(checkbox.value));
            }
        });
        
        this.saveReminderSettings();
        this.showToast('Reminder settings saved', 'success');
        
        // Restart daily check if settings changed
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
        this.startDailyCheck();
    }
    
    /**
     * Get notification permission status
     */
    getNotificationStatus() {
        if (!('Notification' in window)) {
            return 'Not supported';
        }
        
        switch (Notification.permission) {
            case 'granted':
                return 'Enabled';
            case 'denied':
                return 'Blocked';
            default:
                return 'Not requested';
        }
    }
    
    /**
     * Show test reminder
     */
    showTestReminder() {
        const testReminder = {
            id: 'test-reminder',
            drug: {
                id: 'test',
                drugName: 'Test Drug',
                companyName: 'Test Company',
                type: 'NDA',
                pdufaDate: new Date().toISOString().split('T')[0]
            },
            daysUntil: 0,
            type: 'due-today'
        };
        
        this.showReminderModal(testReminder);
        this.showBrowserNotification(testReminder);
    }
    
    /**
     * Get upcoming reminders
     */
    getUpcomingReminders(days = 30) {
        if (!this.dashboard.dataManager) return [];
        
        const today = new Date();
        const futureDate = new Date(today.getTime() + (days * 24 * 60 * 60 * 1000));
        
        const allDrugs = this.dashboard.dataManager.getAllDrugs();
        const upcomingReminders = [];
        
        allDrugs.forEach(drug => {
            if (!drug.pdufaDate || drug.status) return;
            
            const pdufaDate = new Date(drug.pdufaDate);
            if (pdufaDate >= today && pdufaDate <= futureDate) {
                const diffTime = pdufaDate - today;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                upcomingReminders.push({
                    drug: drug,
                    daysUntil: diffDays,
                    pdufaDate: pdufaDate
                });
            }
        });
        
        return upcomingReminders.sort((a, b) => a.daysUntil - b.daysUntil);
    }
    
    /**
     * Create reminder summary widget
     */
    createReminderSummary() {
        const upcoming = this.getUpcomingReminders();
        const summary = document.createElement('div');
        summary.className = 'reminder-summary';
        summary.innerHTML = `
            <div class="summary-header">
                <h4>
                    <i class="fas fa-bell"></i>
                    Upcoming PDUFA Dates
                </h4>
                <button class="btn btn-sm btn-secondary" id="reminder-settings-btn">
                    <i class="fas fa-cog"></i>
                    Settings
                </button>
            </div>
            <div class="summary-content">
                ${upcoming.length === 0 ? 
                    '<p class="no-reminders">No upcoming PDUFA dates in the next 30 days</p>' :
                    upcoming.slice(0, 5).map(reminder => `
                        <div class="reminder-item ${reminder.daysUntil <= 7 ? 'urgent' : ''}">
                            <div class="reminder-drug">${this.escapeHtml(reminder.drug.drugName)}</div>
                            <div class="reminder-days">
                                ${reminder.daysUntil === 0 ? 'Today' : 
                                  reminder.daysUntil === 1 ? 'Tomorrow' : 
                                  `${reminder.daysUntil} days`}
                            </div>
                        </div>
                    `).join('')
                }
            </div>
        `;
        
        // Bind settings button
        const settingsBtn = summary.querySelector('#reminder-settings-btn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                this.showReminderSettings();
            });
        }
        
        return summary;
    }
    
    /**
     * Utility functions
     */
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    formatDate(dateString) {
        if (!dateString) return 'N/A';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
        } catch (error) {
            return 'Invalid Date';
        }
    }
    
    showToast(message, type = 'info') {
        if (this.dashboard && typeof this.dashboard.showToast === 'function') {
            this.dashboard.showToast(message, type);
        } else {
            console.log(`${type.toUpperCase()}: ${message}`);
        }
    }
    
    /**
     * Cleanup when component is destroyed
     */
    destroy() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
        
        // Close any open notifications
        if ('Notification' in window) {
            // Note: There's no direct way to close all notifications programmatically
            // This would typically be handled by the browser
        }
    }
}

// Export for use in other modules
if (typeof window !== 'undefined') {
    window.ReminderManager = ReminderManager;
}
