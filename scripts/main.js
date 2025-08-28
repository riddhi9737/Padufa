/**
 * Main Application Controller for PDUFA Dashboard
 * Handles navigation, initialization, and overall app state management
 */

class PDUFADashboard {
    constructor() {
        this.currentStep = 'calendar';
        this.selectedFilters = {
            period: null,
            type: null,
            category: null,
            therapeuticArea: null
        };
        
        this.init();
    }
    
    /**
     * Initialize the dashboard application
     */
    init() {
        this.bindEvents();
        this.initializeCalendar();
        this.initializeDataManager();
        this.initializeReminders();
        this.updateBreadcrumb();
        
        // Show loading initially
        this.showLoading();
        
        // Simulate initial load delay
        setTimeout(() => {
            this.hideLoading();
        }, 500);
    }
    
    /**
     * Bind event listeners for the application
     */
    bindEvents() {
        // Breadcrumb navigation
        document.querySelectorAll('.breadcrumb-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const step = e.target.dataset.step;
                if (step && this.canNavigateToStep(step)) {
                    this.navigateToStep(step);
                }
            });
        });
        
        // Type selection
        document.querySelectorAll('.type-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const type = e.currentTarget.dataset.type;
                this.selectType(type);
            });
        });
        
        // Therapeutic area selection
        document.querySelectorAll('.therapeutic-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const area = e.currentTarget.dataset.area;
                this.selectTherapeuticArea(area);
            });
        });
        
        // Modal controls
        this.bindModalEvents();
        
        // Add drug button
        document.getElementById('add-drug-btn')?.addEventListener('click', () => {
            this.openDrugModal();
        });
        
        // Export button
        document.getElementById('export-btn')?.addEventListener('click', () => {
            this.exportData();
        });
        
        // Keyboard navigation
        document.addEventListener('keydown', this.handleKeyNavigation.bind(this));
        
        // Window resize handler
        window.addEventListener('resize', this.handleResize.bind(this));
    }
    
    /**
     * Bind modal-related events
     */
    bindModalEvents() {
        // Close modal events
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', this.closeAllModals.bind(this));
        });
        
        // Click outside modal to close
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeAllModals();
                }
            });
        });
        
        // Cancel button
        document.getElementById('cancel-btn')?.addEventListener('click', this.closeAllModals.bind(this));
        
        // Form submission
        document.getElementById('drug-form')?.addEventListener('submit', this.handleDrugFormSubmit.bind(this));
    }
    
    /**
     * Initialize the calendar component
     */
    initializeCalendar() {
        if (typeof CalendarManager !== 'undefined') {
            this.calendarManager = new CalendarManager(this);
        }
    }
    
    /**
     * Initialize the data manager
     */
    initializeDataManager() {
        if (typeof DataManager !== 'undefined') {
            this.dataManager = new DataManager();
        }
    }
    
    /**
     * Initialize the reminders system
     */
    initializeReminders() {
        if (typeof ReminderManager !== 'undefined') {
            this.reminderManager = new ReminderManager(this);
            this.reminderManager.checkDailyReminders();
        }
    }
    
    /**
     * Navigate to a specific step in the workflow
     */
    navigateToStep(step) {
        // Hide all sections
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });
        
        // Show target section
        const targetSection = document.getElementById(`${step}-${step === 'results' ? 'section' : step === 'type' ? 'selection' : step === 'category' ? 'selection' : step === 'therapeutic' ? 'selection' : 'view'}`);
        if (targetSection) {
            targetSection.classList.add('active');
        }
        
        this.currentStep = step;
        this.updateBreadcrumb();
        
        // Load data for results step
        if (step === 'results') {
            this.loadResults();
        }
    }
    
    /**
     * Check if user can navigate to a specific step
     */
    canNavigateToStep(step) {
        const stepOrder = ['calendar', 'type', 'category', 'therapeutic', 'results'];
        const currentIndex = stepOrder.indexOf(this.currentStep);
        const targetIndex = stepOrder.indexOf(step);
        
        // Can only go back or stay on current step
        return targetIndex <= currentIndex;
    }
    
    /**
     * Update breadcrumb navigation
     */
    updateBreadcrumb() {
        document.querySelectorAll('.breadcrumb-item').forEach((item, index) => {
            const step = item.dataset.step;
            item.classList.remove('active', 'completed');
            
            if (step === this.currentStep) {
                item.classList.add('active');
            } else if (this.canNavigateToStep(step) && step !== this.currentStep) {
                item.classList.add('completed');
                item.style.cursor = 'pointer';
            } else {
                item.style.cursor = 'default';
            }
        });
    }
    
    /**
     * Handle calendar period selection
     */
    selectPeriod(period, value) {
        this.selectedFilters.period = { type: period, value: value };
        this.navigateToStep('type');
    }
    
    /**
     * Handle application type selection
     */
    selectType(type) {
        // Clear previous selection
        document.querySelectorAll('.type-card').forEach(card => {
            card.classList.remove('selected');
        });
        
        // Select current type
        document.querySelector(`[data-type="${type}"]`).classList.add('selected');
        this.selectedFilters.type = type;
        
        // Update category options based on type
        this.updateCategoryOptions(type);
        
        setTimeout(() => {
            this.navigateToStep('category');
        }, 300);
    }
    
    /**
     * Update category options based on selected type
     */
    updateCategoryOptions(type) {
        const categoryContainer = document.getElementById('category-options');
        const categoryTitle = document.getElementById('category-title');
        const categorySubtitle = document.getElementById('category-subtitle');
        
        let categories = [];
        
        if (type === 'NDA') {
            categoryTitle.textContent = 'NDA Categories';
            categorySubtitle.textContent = 'Select the NDA category for your application';
            categories = [
                { id: 'nce', title: 'NCE', description: 'New Chemical Entity' },
                { id: 'new-salt', title: 'New Salt', description: 'Existing Active Moiety - New Salt' },
                { id: 'new-dosage', title: 'New Dosage Form', description: 'Existing Active Moiety - New Dosage Form' },
                { id: 'new-combination', title: 'New Combination', description: 'Existing Active Moiety - New Combination' }
            ];
        } else {
            categoryTitle.textContent = 'sNDA Categories';
            categorySubtitle.textContent = 'Select the sNDA category for your supplemental application';
            categories = [
                { id: 'new-indication', title: 'New Indication', description: 'Supplemental application for new indication' },
                { id: 'new-strength', title: 'New Strength', description: 'New strength of existing drug' },
                { id: 'new-route-dosage', title: 'New Route / Dosage Form', description: 'New route of administration or dosage form' },
                { id: 'new-dose-regimen', title: 'New Dose / Regimen', description: 'New recommended dose or regimen' },
                { id: 'new-population', title: 'New Population', description: 'Extension to new patient population' }
            ];
        }
        
        // Clear existing categories
        categoryContainer.innerHTML = '';
        
        // Add new categories
        categories.forEach(category => {
            const categoryCard = document.createElement('div');
            categoryCard.className = 'category-card';
            categoryCard.dataset.category = category.id;
            categoryCard.innerHTML = `
                <h4>${category.title}</h4>
                <p>${category.description}</p>
            `;
            
            categoryCard.addEventListener('click', () => {
                this.selectCategory(category.id);
            });
            
            categoryContainer.appendChild(categoryCard);
        });
    }
    
    /**
     * Handle category selection
     */
    selectCategory(category) {
        // Clear previous selection
        document.querySelectorAll('.category-card').forEach(card => {
            card.classList.remove('selected');
        });
        
        // Select current category
        document.querySelector(`[data-category="${category}"]`).classList.add('selected');
        this.selectedFilters.category = category;
        
        setTimeout(() => {
            this.navigateToStep('therapeutic');
        }, 300);
    }
    
    /**
     * Handle therapeutic area selection
     */
    selectTherapeuticArea(area) {
        // Clear previous selection
        document.querySelectorAll('.therapeutic-card').forEach(card => {
            card.classList.remove('selected');
        });
        
        // Select current area
        document.querySelector(`[data-area="${area}"]`).classList.add('selected');
        this.selectedFilters.therapeuticArea = area;
        
        setTimeout(() => {
            this.navigateToStep('results');
        }, 300);
    }
    
    /**
     * Load and display results
     */
    loadResults() {
        this.showLoading();
        
        // Simulate loading delay
        setTimeout(() => {
            this.updateKPIs();
            this.displayDrugCards();
            this.hideLoading();
        }, 800);
    }
    
    /**
     * Update KPI values
     */
    updateKPIs() {
        const filters = this.selectedFilters;
        const drugs = this.dataManager ? this.dataManager.getFilteredDrugs(filters) : [];
        
        // Update KPI values
        document.getElementById('total-pdufa').textContent = drugs.length;
        document.getElementById('nda-count').textContent = drugs.filter(d => d.type === 'NDA').length;
        document.getElementById('snda-count').textContent = drugs.filter(d => d.type === 'sNDA').length;
        document.getElementById('priority-count').textContent = 
            drugs.filter(d => d.designations && d.designations.includes('Priority Review')).length;
    }
    
    /**
     * Display drug cards based on current filters
     */
    displayDrugCards() {
        if (!this.dataManager) return;
        
        const container = document.getElementById('drug-cards');
        const emptyState = document.getElementById('empty-state');
        const filters = this.selectedFilters;
        const drugs = this.dataManager.getFilteredDrugs(filters);
        
        if (drugs.length === 0) {
            container.innerHTML = '';
            container.appendChild(emptyState);
            emptyState.style.display = 'block';
            return;
        }
        
        emptyState.style.display = 'none';
        
        // Clear existing cards
        container.innerHTML = '';
        
        // Create drug cards
        drugs.forEach(drug => {
            const card = this.createDrugCard(drug);
            container.appendChild(card);
        });
    }
    
    /**
     * Create a drug card element
     */
    createDrugCard(drug) {
        if (typeof DrugCardManager !== 'undefined') {
            return DrugCardManager.createCard(drug, this);
        }
        
        // Fallback if DrugCardManager not available
        const card = document.createElement('div');
        card.className = 'drug-card';
        card.innerHTML = `
            <div class="drug-card-header">
                <div class="drug-card-title">${drug.drugName}</div>
                <div class="drug-card-company">${drug.companyName}</div>
                <div class="drug-card-type">${drug.type}</div>
            </div>
            <div class="drug-card-body">
                <div class="pdufa-date">
                    <div class="pdufa-date-label">PDUFA Date</div>
                    <div class="pdufa-date-value">${this.formatDate(drug.pdufaDate)}</div>
                </div>
                <div class="drug-info-value">${drug.indication}</div>
            </div>
        `;
        return card;
    }
    
    /**
     * Open the drug entry modal
     */
    openDrugModal(drug = null) {
        const modal = document.getElementById('drug-modal');
        const title = document.getElementById('modal-title');
        const form = document.getElementById('drug-form');
        
        if (drug) {
            title.textContent = 'Edit Drug Entry';
            this.populateFormWithDrug(drug);
        } else {
            title.textContent = 'Add New Drug Entry';
            form.reset();
        }
        
        // Show/hide NDA mapping for sNDA
        this.updateNDAMapping();
        
        modal.classList.add('active');
        
        // Focus first input
        setTimeout(() => {
            const firstInput = form.querySelector('input, select, textarea');
            if (firstInput) firstInput.focus();
        }, 100);
    }
    
    /**
     * Update NDA mapping dropdown visibility and options
     */
    updateNDAMapping() {
        const mappingGroup = document.getElementById('nda-mapping-group');
        const linkedNdaSelect = document.getElementById('linked-nda');
        
        if (this.selectedFilters.type === 'sNDA') {
            mappingGroup.style.display = 'block';
            
            // Populate with existing NDAs
            if (this.dataManager) {
                const ndas = this.dataManager.getAllNDAs();
                linkedNdaSelect.innerHTML = '<option value="">Select an existing NDA...</option>';
                
                ndas.forEach(nda => {
                    const option = document.createElement('option');
                    option.value = nda.id;
                    option.textContent = `${nda.drugName} (${nda.companyName})`;
                    linkedNdaSelect.appendChild(option);
                });
            }
        } else {
            mappingGroup.style.display = 'none';
        }
    }
    
    /**
     * Handle drug form submission
     */
    handleDrugFormSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const drugData = {
            id: Date.now().toString(),
            ...this.selectedFilters,
            drugName: formData.get('drugName'),
            activeIngredient: formData.get('activeIngredient'),
            companyName: formData.get('companyName'),
            routeOfAdministration: formData.get('routeOfAdministration'),
            dosageForm: formData.get('dosageForm'),
            strength: formData.get('strength'),
            dosingRegimen: formData.get('dosingRegimen'),
            indication: formData.get('indication'),
            pdufaDate: formData.get('pdufaDate'),
            peakSales: parseFloat(formData.get('peakSales')) || null,
            comments: formData.get('comments'),
            linkedNda: formData.get('linkedNda') || null,
            designations: formData.getAll('designations'),
            createdAt: new Date().toISOString()
        };
        
        // Validate required fields
        if (this.validateDrugData(drugData)) {
            this.saveDrugData(drugData);
            this.closeAllModals();
            this.loadResults();
            this.showSuccessMessage('Drug entry saved successfully!');
        }
    }
    
    /**
     * Validate drug data
     */
    validateDrugData(data) {
        const requiredFields = ['drugName', 'activeIngredient', 'companyName', 'indication', 'pdufaDate'];
        
        for (const field of requiredFields) {
            if (!data[field] || data[field].trim() === '') {
                this.showErrorMessage(`${this.formatFieldName(field)} is required.`);
                return false;
            }
        }
        
        // Validate sNDA mapping
        if (data.type === 'sNDA' && !data.linkedNda) {
            this.showErrorMessage('Please select an existing NDA to link this sNDA to.');
            return false;
        }
        
        // Validate PDUFA date
        const pdufaDate = new Date(data.pdufaDate);
        if (pdufaDate < new Date()) {
            const confirm = window.confirm('The PDUFA date is in the past. Do you want to continue?');
            if (!confirm) return false;
        }
        
        return true;
    }
    
    /**
     * Save drug data
     */
    saveDrugData(data) {
        if (this.dataManager) {
            this.dataManager.saveDrug(data);
        }
    }
    
    /**
     * Close all modals
     */
    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
    }
    
    /**
     * Export data functionality
     */
    exportData() {
        if (!this.dataManager) return;
        
        const filters = this.selectedFilters;
        const drugs = this.dataManager.getFilteredDrugs(filters);
        
        if (drugs.length === 0) {
            this.showErrorMessage('No data to export.');
            return;
        }
        
        // Create CSV content
        const headers = [
            'Drug Name', 'Active Ingredient', 'Company', 'Type', 'Category',
            'Therapeutic Area', 'Indication', 'PDUFA Date', 'Peak Sales',
            'Route of Administration', 'Dosage Form', 'Strength',
            'Dosing Regimen', 'Designations', 'Comments'
        ];
        
        const csvRows = [headers.join(',')];
        
        drugs.forEach(drug => {
            const row = [
                this.escapeCsvField(drug.drugName),
                this.escapeCsvField(drug.activeIngredient),
                this.escapeCsvField(drug.companyName),
                this.escapeCsvField(drug.type),
                this.escapeCsvField(drug.category),
                this.escapeCsvField(drug.therapeuticArea),
                this.escapeCsvField(drug.indication),
                drug.pdufaDate,
                drug.peakSales || '',
                this.escapeCsvField(drug.routeOfAdministration || ''),
                this.escapeCsvField(drug.dosageForm || ''),
                this.escapeCsvField(drug.strength || ''),
                this.escapeCsvField(drug.dosingRegimen || ''),
                this.escapeCsvField((drug.designations || []).join('; ')),
                this.escapeCsvField(drug.comments || '')
            ];
            csvRows.push(row.join(','));
        });
        
        // Download CSV
        const csvContent = csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pdufa_dashboard_export_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showSuccessMessage('Data exported successfully!');
    }
    
    /**
     * Escape CSV field
     */
    escapeCsvField(field) {
        if (field.includes(',') || field.includes('"') || field.includes('\n')) {
            return `"${field.replace(/"/g, '""')}"`;
        }
        return field;
    }
    
    /**
     * Handle keyboard navigation
     */
    handleKeyNavigation(e) {
        // ESC to close modals
        if (e.key === 'Escape') {
            this.closeAllModals();
        }
        
        // Arrow keys for navigation (when not in form fields)
        if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
            switch (e.key) {
                case 'ArrowLeft':
                    this.navigateToPreviousStep();
                    break;
                case 'ArrowRight':
                    this.navigateToNextStep();
                    break;
            }
        }
    }
    
    /**
     * Navigate to previous step
     */
    navigateToPreviousStep() {
        const steps = ['calendar', 'type', 'category', 'therapeutic', 'results'];
        const currentIndex = steps.indexOf(this.currentStep);
        if (currentIndex > 0) {
            this.navigateToStep(steps[currentIndex - 1]);
        }
    }
    
    /**
     * Navigate to next step
     */
    navigateToNextStep() {
        const steps = ['calendar', 'type', 'category', 'therapeutic', 'results'];
        const currentIndex = steps.indexOf(this.currentStep);
        if (currentIndex < steps.length - 1) {
            const nextStep = steps[currentIndex + 1];
            if (this.canNavigateToStep(nextStep)) {
                this.navigateToStep(nextStep);
            }
        }
    }
    
    /**
     * Handle window resize
     */
    handleResize() {
        // Recalculate any layout-dependent elements
        if (this.currentStep === 'results') {
            setTimeout(() => {
                this.displayDrugCards();
            }, 100);
        }
    }
    
    /**
     * Show loading overlay
     */
    showLoading() {
        document.getElementById('loading').classList.add('active');
    }
    
    /**
     * Hide loading overlay
     */
    hideLoading() {
        document.getElementById('loading').classList.remove('active');
    }
    
    /**
     * Show success message
     */
    showSuccessMessage(message) {
        this.showToast(message, 'success');
    }
    
    /**
     * Show error message
     */
    showErrorMessage(message) {
        this.showToast(message, 'error');
    }
    
    /**
     * Show toast notification
     */
    showToast(message, type = 'info') {
        // Create toast element
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
        `;
        
        // Add toast styles if not exists
        if (!document.getElementById('toast-styles')) {
            const style = document.createElement('style');
            style.id = 'toast-styles';
            style.textContent = `
                .toast {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: white;
                    border-radius: var(--border-radius-md);
                    padding: var(--spacing-md);
                    box-shadow: var(--shadow-xl);
                    z-index: 10000;
                    animation: slideInRight 0.3s ease-out;
                    border-left: 4px solid var(--info-color);
                    max-width: 400px;
                }
                .toast-success { border-left-color: var(--success-color); }
                .toast-error { border-left-color: var(--error-color); }
                .toast-content {
                    display: flex;
                    align-items: center;
                    gap: var(--spacing-sm);
                }
                .toast-success i { color: var(--success-color); }
                .toast-error i { color: var(--error-color); }
                .toast i { color: var(--info-color); }
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(toast);
        
        // Remove toast after delay
        setTimeout(() => {
            toast.style.animation = 'slideInRight 0.3s ease-out reverse';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }
    
    /**
     * Format field name for display
     */
    formatFieldName(fieldName) {
        return fieldName
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase())
            .trim();
    }
    
    /**
     * Format date for display
     */
    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }
    
    /**
     * Populate form with drug data for editing
     */
    populateFormWithDrug(drug) {
        const form = document.getElementById('drug-form');
        const formData = new FormData();
        
        Object.keys(drug).forEach(key => {
            const input = form.querySelector(`[name="${key}"]`);
            if (input) {
                if (input.type === 'checkbox') {
                    // Handle designations checkboxes
                    if (key === 'designations' && Array.isArray(drug[key])) {
                        const checkboxes = form.querySelectorAll(`[name="${key}"]`);
                        checkboxes.forEach(checkbox => {
                            checkbox.checked = drug[key].includes(checkbox.value);
                        });
                    }
                } else {
                    input.value = drug[key] || '';
                }
            }
        });
    }
}

// Initialize the dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.pdufa = new PDUFADashboard();
});
