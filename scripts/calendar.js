/**
 * Calendar Manager for PDUFA Dashboard
 * Handles calendar generation and period selection functionality
 */

class CalendarManager {
    constructor(dashboardInstance) {
        this.dashboard = dashboardInstance;
        this.currentYear = new Date().getFullYear();
        this.currentMonth = new Date().getMonth();
        this.init();
    }
    
    /**
     * Initialize calendar manager
     */
    init() {
        this.generateCalendarOptions();
        this.bindCalendarEvents();
    }
    
    /**
     * Generate all calendar options for different time periods
     */
    generateCalendarOptions() {
        this.generateMonthlyOptions();
        this.generateQuarterlyOptions();
        this.generateHalfYearlyOptions();
        this.generateYearlyOptions();
    }
    
    /**
     * Generate monthly calendar options
     */
    generateMonthlyOptions() {
        const container = document.getElementById('monthly-options');
        if (!container) return;
        
        container.innerHTML = '';
        
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        
        // Generate for current year and next year
        for (let yearOffset = 0; yearOffset <= 1; yearOffset++) {
            const year = this.currentYear + yearOffset;
            
            months.forEach((month, index) => {
                // For current year, only show current month onwards
                if (yearOffset === 0 && index < this.currentMonth) {
                    return;
                }
                
                const option = this.createCalendarOption(
                    `${month} ${year}`,
                    'monthly',
                    `${year}-${String(index + 1).padStart(2, '0')}`
                );
                
                // Highlight current month
                if (yearOffset === 0 && index === this.currentMonth) {
                    option.classList.add('current-period');
                }
                
                container.appendChild(option);
            });
        }
    }
    
    /**
     * Generate quarterly calendar options
     */
    generateQuarterlyOptions() {
        const container = document.getElementById('quarterly-options');
        if (!container) return;
        
        container.innerHTML = '';
        
        const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
        const quarterMonths = [
            'Jan-Mar', 'Apr-Jun', 'Jul-Sep', 'Oct-Dec'
        ];
        
        // Generate for current year and next year
        for (let yearOffset = 0; yearOffset <= 1; yearOffset++) {
            const year = this.currentYear + yearOffset;
            
            quarters.forEach((quarter, index) => {
                const currentQuarter = Math.floor(this.currentMonth / 3);
                
                // For current year, only show current quarter onwards
                if (yearOffset === 0 && index < currentQuarter) {
                    return;
                }
                
                const option = this.createCalendarOption(
                    `${quarter} ${year}`,
                    'quarterly',
                    `${year}-Q${index + 1}`,
                    quarterMonths[index]
                );
                
                // Highlight current quarter
                if (yearOffset === 0 && index === currentQuarter) {
                    option.classList.add('current-period');
                }
                
                container.appendChild(option);
            });
        }
    }
    
    /**
     * Generate half-yearly calendar options
     */
    generateHalfYearlyOptions() {
        const container = document.getElementById('half-yearly-options');
        if (!container) return;
        
        container.innerHTML = '';
        
        const halves = [
            { label: 'H1', months: 'Jan-Jun' },
            { label: 'H2', months: 'Jul-Dec' }
        ];
        
        // Generate for current year and next year
        for (let yearOffset = 0; yearOffset <= 1; yearOffset++) {
            const year = this.currentYear + yearOffset;
            
            halves.forEach((half, index) => {
                const currentHalf = Math.floor(this.currentMonth / 6);
                
                // For current year, only show current half onwards
                if (yearOffset === 0 && index < currentHalf) {
                    return;
                }
                
                const option = this.createCalendarOption(
                    `${half.label} ${year}`,
                    'half-yearly',
                    `${year}-H${index + 1}`,
                    half.months
                );
                
                // Highlight current half
                if (yearOffset === 0 && index === currentHalf) {
                    option.classList.add('current-period');
                }
                
                container.appendChild(option);
            });
        }
    }
    
    /**
     * Generate yearly calendar options
     */
    generateYearlyOptions() {
        const container = document.getElementById('yearly-options');
        if (!container) return;
        
        container.innerHTML = '';
        
        // Generate for current year and next 3 years
        for (let yearOffset = 0; yearOffset <= 3; yearOffset++) {
            const year = this.currentYear + yearOffset;
            
            const option = this.createCalendarOption(
                year.toString(),
                'yearly',
                year.toString()
            );
            
            // Highlight current year
            if (yearOffset === 0) {
                option.classList.add('current-period');
            }
            
            container.appendChild(option);
        }
    }
    
    /**
     * Create a calendar option element
     */
    createCalendarOption(displayText, periodType, value, subtitle = null) {
        const option = document.createElement('div');
        option.className = 'calendar-option';
        option.dataset.period = periodType;
        option.dataset.value = value;
        
        const mainText = document.createElement('div');
        mainText.className = 'option-main';
        mainText.textContent = displayText;
        option.appendChild(mainText);
        
        if (subtitle) {
            const subText = document.createElement('div');
            subText.className = 'option-subtitle';
            subText.textContent = subtitle;
            option.appendChild(subText);
        }
        
        // Add hover effect with period info
        this.addHoverEffect(option, periodType, value);
        
        return option;
    }
    
    /**
     * Add hover effect and tooltips to calendar options
     */
    addHoverEffect(option, periodType, value) {
        option.addEventListener('mouseenter', () => {
            this.showCalendarTooltip(option, periodType, value);
        });
        
        option.addEventListener('mouseleave', () => {
            this.hideCalendarTooltip();
        });
    }
    
    /**
     * Show calendar tooltip with additional information
     */
    showCalendarTooltip(option, periodType, value) {
        // Remove existing tooltip
        this.hideCalendarTooltip();
        
        const tooltip = document.createElement('div');
        tooltip.className = 'calendar-tooltip';
        tooltip.innerHTML = this.getTooltipContent(periodType, value);
        
        document.body.appendChild(tooltip);
        
        // Position tooltip
        const rect = option.getBoundingClientRect();
        tooltip.style.position = 'absolute';
        tooltip.style.top = `${rect.bottom + 5}px`;
        tooltip.style.left = `${rect.left}px`;
        tooltip.style.zIndex = '1000';
        
        // Add tooltip styles if not exists
        if (!document.getElementById('calendar-tooltip-styles')) {
            this.addTooltipStyles();
        }
    }
    
    /**
     * Hide calendar tooltip
     */
    hideCalendarTooltip() {
        const existingTooltip = document.querySelector('.calendar-tooltip');
        if (existingTooltip) {
            existingTooltip.remove();
        }
    }
    
    /**
     * Get tooltip content based on period type
     */
    getTooltipContent(periodType, value) {
        const dateRange = this.getDateRangeForPeriod(periodType, value);
        const duration = this.calculateDuration(dateRange.start, dateRange.end);
        
        return `
            <div class="tooltip-header">${this.formatPeriodName(periodType)}</div>
            <div class="tooltip-content">
                <div class="tooltip-row">
                    <span class="tooltip-label">Period:</span>
                    <span class="tooltip-value">${this.formatDateRange(dateRange)}</span>
                </div>
                <div class="tooltip-row">
                    <span class="tooltip-label">Duration:</span>
                    <span class="tooltip-value">${duration}</span>
                </div>
            </div>
        `;
    }
    
    /**
     * Get date range for a given period
     */
    getDateRangeForPeriod(periodType, value) {
        let startDate, endDate;
        
        switch (periodType) {
            case 'monthly':
                const [year, month] = value.split('-');
                startDate = new Date(year, month - 1, 1);
                endDate = new Date(year, month, 0);
                break;
                
            case 'quarterly':
                const [qYear, quarter] = value.split('-Q');
                const quarterNum = parseInt(quarter);
                const startMonth = (quarterNum - 1) * 3;
                startDate = new Date(qYear, startMonth, 1);
                endDate = new Date(qYear, startMonth + 3, 0);
                break;
                
            case 'half-yearly':
                const [hYear, half] = value.split('-H');
                const halfNum = parseInt(half);
                const halfStartMonth = (halfNum - 1) * 6;
                startDate = new Date(hYear, halfStartMonth, 1);
                endDate = new Date(hYear, halfStartMonth + 6, 0);
                break;
                
            case 'yearly':
                const yearNum = parseInt(value);
                startDate = new Date(yearNum, 0, 1);
                endDate = new Date(yearNum, 11, 31);
                break;
                
            default:
                startDate = new Date();
                endDate = new Date();
        }
        
        return { start: startDate, end: endDate };
    }
    
    /**
     * Format date range for display
     */
    formatDateRange(dateRange) {
        const options = { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        };
        
        const start = dateRange.start.toLocaleDateString('en-US', options);
        const end = dateRange.end.toLocaleDateString('en-US', options);
        
        return `${start} - ${end}`;
    }
    
    /**
     * Calculate duration between two dates
     */
    calculateDuration(startDate, endDate) {
        const diffTime = Math.abs(endDate - startDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 7) {
            return `${diffDays} days`;
        } else if (diffDays < 30) {
            const weeks = Math.floor(diffDays / 7);
            return `${weeks} week${weeks > 1 ? 's' : ''}`;
        } else if (diffDays < 365) {
            const months = Math.floor(diffDays / 30);
            return `${months} month${months > 1 ? 's' : ''}`;
        } else {
            const years = Math.floor(diffDays / 365);
            return `${years} year${years > 1 ? 's' : ''}`;
        }
    }
    
    /**
     * Format period name for display
     */
    formatPeriodName(periodType) {
        const names = {
            'monthly': 'Monthly Period',
            'quarterly': 'Quarterly Period',
            'half-yearly': 'Half-Yearly Period',
            'yearly': 'Yearly Period'
        };
        
        return names[periodType] || 'Time Period';
    }
    
    /**
     * Add tooltip styles
     */
    addTooltipStyles() {
        const style = document.createElement('style');
        style.id = 'calendar-tooltip-styles';
        style.textContent = `
            .calendar-tooltip {
                background: var(--white);
                border: 1px solid var(--gray-300);
                border-radius: var(--border-radius-md);
                box-shadow: var(--shadow-lg);
                padding: var(--spacing-md);
                max-width: 250px;
                font-size: var(--font-size-sm);
                animation: fadeIn 0.2s ease-out;
            }
            
            .tooltip-header {
                font-weight: 600;
                color: var(--primary-color);
                margin-bottom: var(--spacing-sm);
                border-bottom: 1px solid var(--gray-200);
                padding-bottom: var(--spacing-xs);
            }
            
            .tooltip-row {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: var(--spacing-xs);
            }
            
            .tooltip-label {
                color: var(--gray-600);
                font-weight: 500;
            }
            
            .tooltip-value {
                color: var(--gray-800);
                font-weight: 600;
            }
            
            .option-subtitle {
                font-size: var(--font-size-xs);
                color: var(--gray-500);
                margin-top: var(--spacing-xs);
                font-weight: 500;
            }
            
            .current-period {
                background-color: var(--primary-color) !important;
                color: var(--white) !important;
                box-shadow: var(--shadow-md);
            }
            
            .current-period .option-subtitle {
                color: rgba(255, 255, 255, 0.8) !important;
            }
        `;
        
        document.head.appendChild(style);
    }
    
    /**
     * Bind calendar event listeners
     */
    bindCalendarEvents() {
        document.addEventListener('click', (e) => {
            if (e.target.closest('.calendar-option')) {
                const option = e.target.closest('.calendar-option');
                this.handleCalendarSelection(option);
            }
        });
        
        // Add keyboard navigation for calendar options
        document.addEventListener('keydown', (e) => {
            if (this.dashboard.currentStep === 'calendar') {
                this.handleCalendarKeyNavigation(e);
            }
        });
    }
    
    /**
     * Handle calendar option selection
     */
    handleCalendarSelection(option) {
        const periodType = option.dataset.period;
        const value = option.dataset.value;
        
        // Clear previous selections
        document.querySelectorAll('.calendar-option.selected').forEach(opt => {
            opt.classList.remove('selected');
        });
        
        // Select current option
        option.classList.add('selected');
        
        // Add selection animation
        option.style.animation = 'pulse 0.3s ease-in-out';
        setTimeout(() => {
            option.style.animation = '';
        }, 300);
        
        // Notify dashboard of selection
        if (this.dashboard && typeof this.dashboard.selectPeriod === 'function') {
            this.dashboard.selectPeriod(periodType, value);
        }
        
        // Hide tooltip
        this.hideCalendarTooltip();
    }
    
    /**
     * Handle keyboard navigation for calendar
     */
    handleCalendarKeyNavigation(e) {
        const calendarOptions = document.querySelectorAll('.calendar-option');
        const currentSelected = document.querySelector('.calendar-option.selected');
        
        if (calendarOptions.length === 0) return;
        
        let currentIndex = currentSelected ? 
            Array.from(calendarOptions).indexOf(currentSelected) : -1;
        
        switch (e.key) {
            case 'ArrowRight':
            case 'ArrowDown':
                e.preventDefault();
                currentIndex = (currentIndex + 1) % calendarOptions.length;
                this.focusCalendarOption(calendarOptions[currentIndex]);
                break;
                
            case 'ArrowLeft':
            case 'ArrowUp':
                e.preventDefault();
                currentIndex = currentIndex <= 0 ? 
                    calendarOptions.length - 1 : currentIndex - 1;
                this.focusCalendarOption(calendarOptions[currentIndex]);
                break;
                
            case 'Enter':
            case ' ':
                e.preventDefault();
                if (currentSelected) {
                    this.handleCalendarSelection(currentSelected);
                }
                break;
        }
    }
    
    /**
     * Focus a calendar option
     */
    focusCalendarOption(option) {
        // Remove previous focus
        document.querySelectorAll('.calendar-option.focused').forEach(opt => {
            opt.classList.remove('focused');
        });
        
        // Add focus to current option
        option.classList.add('focused');
        option.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'nearest' 
        });
        
        // Add focus styles if not exists
        if (!document.getElementById('calendar-focus-styles')) {
            this.addFocusStyles();
        }
    }
    
    /**
     * Add focus styles for keyboard navigation
     */
    addFocusStyles() {
        const style = document.createElement('style');
        style.id = 'calendar-focus-styles';
        style.textContent = `
            .calendar-option.focused {
                outline: 2px solid var(--primary-color);
                outline-offset: 2px;
            }
            
            .calendar-option.selected {
                background-color: var(--primary-color);
                color: var(--white);
                border-color: var(--primary-color);
            }
            
            .calendar-option.selected .option-subtitle {
                color: rgba(255, 255, 255, 0.8);
            }
        `;
        
        document.head.appendChild(style);
    }
    
    /**
     * Get currently selected period
     */
    getSelectedPeriod() {
        const selectedOption = document.querySelector('.calendar-option.selected');
        if (!selectedOption) return null;
        
        return {
            type: selectedOption.dataset.period,
            value: selectedOption.dataset.value
        };
    }
    
    /**
     * Reset calendar selection
     */
    resetSelection() {
        document.querySelectorAll('.calendar-option.selected').forEach(opt => {
            opt.classList.remove('selected');
        });
    }
    
    /**
     * Highlight periods with existing data
     */
    highlightPeriodsWithData(dataManager) {
        if (!dataManager) return;
        
        const allDrugs = dataManager.getAllDrugs();
        const periodsWithData = new Set();
        
        // Collect all periods that have data
        allDrugs.forEach(drug => {
            const pdufaDate = new Date(drug.pdufaDate);
            const year = pdufaDate.getFullYear();
            const month = pdufaDate.getMonth() + 1;
            const quarter = Math.ceil(month / 3);
            const half = Math.ceil(month / 6);
            
            // Add monthly period
            periodsWithData.add(`monthly-${year}-${String(month).padStart(2, '0')}`);
            
            // Add quarterly period
            periodsWithData.add(`quarterly-${year}-Q${quarter}`);
            
            // Add half-yearly period
            periodsWithData.add(`half-yearly-${year}-H${half}`);
            
            // Add yearly period
            periodsWithData.add(`yearly-${year}`);
        });
        
        // Highlight calendar options with data
        document.querySelectorAll('.calendar-option').forEach(option => {
            const periodType = option.dataset.period;
            const value = option.dataset.value;
            const key = `${periodType}-${value}`;
            
            if (periodsWithData.has(key)) {
                option.classList.add('has-data');
                
                // Add data indicator
                if (!option.querySelector('.data-indicator')) {
                    const indicator = document.createElement('div');
                    indicator.className = 'data-indicator';
                    indicator.title = 'Period contains PDUFA data';
                    option.appendChild(indicator);
                }
            }
        });
        
        // Add data indicator styles
        this.addDataIndicatorStyles();
    }
    
    /**
     * Add data indicator styles
     */
    addDataIndicatorStyles() {
        if (document.getElementById('data-indicator-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'data-indicator-styles';
        style.textContent = `
            .calendar-option.has-data {
                position: relative;
            }
            
            .data-indicator {
                position: absolute;
                top: 4px;
                right: 4px;
                width: 8px;
                height: 8px;
                background-color: var(--success-color);
                border-radius: 50%;
                border: 1px solid var(--white);
            }
            
            .calendar-option.selected .data-indicator {
                background-color: var(--white);
                border-color: var(--primary-color);
            }
        `;
        
        document.head.appendChild(style);
    }
    
    /**
     * Refresh calendar with current data
     */
    refresh(dataManager = null) {
        this.generateCalendarOptions();
        
        if (dataManager) {
            setTimeout(() => {
                this.highlightPeriodsWithData(dataManager);
            }, 100);
        }
    }
}

// Export for use in other modules
if (typeof window !== 'undefined') {
    window.CalendarManager = CalendarManager;
}
