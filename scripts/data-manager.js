/**
 * Data Manager for PDUFA Dashboard
 * Handles local storage operations and data filtering
 */

class DataManager {
    constructor() {
        this.storageKey = 'pdufa_dashboard_data';
        this.init();
    }
    
    /**
     * Initialize data manager
     */
    init() {
        this.loadData();
    }
    
    /**
     * Load data from localStorage
     */
    loadData() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            this.data = stored ? JSON.parse(stored) : { drugs: [] };
        } catch (error) {
            console.error('Error loading data from localStorage:', error);
            this.data = { drugs: [] };
        }
    }
    
    /**
     * Save data to localStorage
     */
    saveData() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.data));
        } catch (error) {
            console.error('Error saving data to localStorage:', error);
            throw new Error('Failed to save data. Storage might be full.');
        }
    }
    
    /**
     * Save a drug entry
     */
    saveDrug(drugData) {
        // Generate unique ID if not provided
        if (!drugData.id) {
            drugData.id = this.generateId();
        }
        
        // Add timestamps
        if (!drugData.createdAt) {
            drugData.createdAt = new Date().toISOString();
        }
        drugData.updatedAt = new Date().toISOString();
        
        // Check if updating existing drug
        const existingIndex = this.data.drugs.findIndex(drug => drug.id === drugData.id);
        
        if (existingIndex >= 0) {
            // Update existing
            this.data.drugs[existingIndex] = { ...this.data.drugs[existingIndex], ...drugData };
        } else {
            // Add new
            this.data.drugs.push(drugData);
        }
        
        this.saveData();
        return drugData;
    }
    
    /**
     * Get a drug by ID
     */
    getDrug(id) {
        return this.data.drugs.find(drug => drug.id === id) || null;
    }
    
    /**
     * Delete a drug entry
     */
    deleteDrug(id) {
        const index = this.data.drugs.findIndex(drug => drug.id === id);
        if (index >= 0) {
            this.data.drugs.splice(index, 1);
            this.saveData();
            return true;
        }
        return false;
    }
    
    /**
     * Get all drugs
     */
    getAllDrugs() {
        return [...this.data.drugs];
    }
    
    /**
     * Get all NDAs (for sNDA mapping)
     */
    getAllNDAs() {
        return this.data.drugs.filter(drug => drug.type === 'NDA');
    }
    
    /**
     * Get filtered drugs based on current selection
     */
    getFilteredDrugs(filters) {
        let filteredDrugs = [...this.data.drugs];
        
        // Filter by application type
        if (filters.type) {
            filteredDrugs = filteredDrugs.filter(drug => drug.type === filters.type);
        }
        
        // Filter by category
        if (filters.category) {
            filteredDrugs = filteredDrugs.filter(drug => drug.category === filters.category);
        }
        
        // Filter by therapeutic area
        if (filters.therapeuticArea) {
            filteredDrugs = filteredDrugs.filter(drug => drug.therapeuticArea === filters.therapeuticArea);
        }
        
        // Filter by time period
        if (filters.period) {
            filteredDrugs = this.filterByTimePeriod(filteredDrugs, filters.period);
        }
        
        // Sort by PDUFA date
        filteredDrugs.sort((a, b) => new Date(a.pdufaDate) - new Date(b.pdufaDate));
        
        return filteredDrugs;
    }
    
    /**
     * Filter drugs by time period
     */
    filterByTimePeriod(drugs, period) {
        if (!period || !period.type || !period.value) {
            return drugs;
        }
        
        const now = new Date();
        let startDate, endDate;
        
        switch (period.type) {
            case 'monthly':
                const [year, month] = period.value.split('-');
                startDate = new Date(year, month - 1, 1);
                endDate = new Date(year, month, 0); // Last day of month
                break;
                
            case 'quarterly':
                const [qYear, quarter] = period.value.split('-Q');
                const quarterNum = parseInt(quarter);
                const startMonth = (quarterNum - 1) * 3;
                startDate = new Date(qYear, startMonth, 1);
                endDate = new Date(qYear, startMonth + 3, 0);
                break;
                
            case 'half-yearly':
                const [hYear, half] = period.value.split('-H');
                const halfNum = parseInt(half);
                const halfStartMonth = (halfNum - 1) * 6;
                startDate = new Date(hYear, halfStartMonth, 1);
                endDate = new Date(hYear, halfStartMonth + 6, 0);
                break;
                
            case 'yearly':
                const yearNum = parseInt(period.value);
                startDate = new Date(yearNum, 0, 1);
                endDate = new Date(yearNum, 11, 31);
                break;
                
            default:
                return drugs;
        }
        
        return drugs.filter(drug => {
            const pdufaDate = new Date(drug.pdufaDate);
            return pdufaDate >= startDate && pdufaDate <= endDate;
        });
    }
    
    /**
     * Get drugs with upcoming PDUFA dates
     */
    getUpcomingPDUFAs(daysAhead = 30) {
        const now = new Date();
        const futureDate = new Date(now.getTime() + (daysAhead * 24 * 60 * 60 * 1000));
        
        return this.data.drugs.filter(drug => {
            const pdufaDate = new Date(drug.pdufaDate);
            return pdufaDate >= now && pdufaDate <= futureDate;
        }).sort((a, b) => new Date(a.pdufaDate) - new Date(b.pdufaDate));
    }
    
    /**
     * Get drugs with PDUFA dates today
     */
    getTodaysPDUFAs() {
        const today = new Date();
        const todayString = today.toISOString().split('T')[0];
        
        return this.data.drugs.filter(drug => {
            return drug.pdufaDate === todayString;
        });
    }
    
    /**
     * Get drugs by therapeutic area
     */
    getDrugsByTherapeuticArea(area) {
        return this.data.drugs.filter(drug => drug.therapeuticArea === area);
    }
    
    /**
     * Get drugs by company
     */
    getDrugsByCompany(company) {
        return this.data.drugs.filter(drug => 
            drug.companyName.toLowerCase().includes(company.toLowerCase())
        );
    }
    
    /**
     * Search drugs by various criteria
     */
    searchDrugs(query) {
        if (!query || query.trim() === '') {
            return this.getAllDrugs();
        }
        
        const searchTerm = query.toLowerCase();
        
        return this.data.drugs.filter(drug => {
            return (
                drug.drugName.toLowerCase().includes(searchTerm) ||
                drug.activeIngredient.toLowerCase().includes(searchTerm) ||
                drug.companyName.toLowerCase().includes(searchTerm) ||
                drug.indication.toLowerCase().includes(searchTerm) ||
                (drug.comments && drug.comments.toLowerCase().includes(searchTerm)) ||
                (drug.therapeuticArea && drug.therapeuticArea.toLowerCase().includes(searchTerm))
            );
        });
    }
    
    /**
     * Get statistics for dashboard KPIs
     */
    getStatistics(filters = {}) {
        const drugs = this.getFilteredDrugs(filters);
        
        const stats = {
            totalDrugs: drugs.length,
            ndaCount: drugs.filter(d => d.type === 'NDA').length,
            sndaCount: drugs.filter(d => d.type === 'sNDA').length,
            priorityReviews: drugs.filter(d => 
                d.designations && d.designations.includes('Priority Review')
            ).length,
            fastTrack: drugs.filter(d => 
                d.designations && d.designations.includes('Fast Track Designation')
            ).length,
            breakthrough: drugs.filter(d => 
                d.designations && d.designations.includes('Breakthrough Therapy Designation')
            ).length,
            orphan: drugs.filter(d => 
                d.designations && d.designations.includes('Orphan Drug Designation')
            ).length,
            upcomingPDUFAs: this.getUpcomingPDUFAs().length,
            todaysPDUFAs: this.getTodaysPDUFAs().length
        };
        
        // Calculate therapeutic area distribution
        stats.therapeuticAreas = {};
        drugs.forEach(drug => {
            if (drug.therapeuticArea) {
                stats.therapeuticAreas[drug.therapeuticArea] = 
                    (stats.therapeuticAreas[drug.therapeuticArea] || 0) + 1;
            }
        });
        
        // Calculate peak sales totals
        const drugsWithSales = drugs.filter(d => d.peakSales && d.peakSales > 0);
        stats.totalPeakSales = drugsWithSales.reduce((sum, drug) => sum + drug.peakSales, 0);
        stats.averagePeakSales = drugsWithSales.length > 0 ? 
            stats.totalPeakSales / drugsWithSales.length : 0;
        
        return stats;
    }
    
    /**
     * Export data in JSON format
     */
    exportToJSON() {
        return JSON.stringify(this.data, null, 2);
    }
    
    /**
     * Import data from JSON
     */
    importFromJSON(jsonData) {
        try {
            const importedData = JSON.parse(jsonData);
            
            // Validate structure
            if (!importedData.drugs || !Array.isArray(importedData.drugs)) {
                throw new Error('Invalid data structure');
            }
            
            // Validate each drug entry
            importedData.drugs.forEach((drug, index) => {
                if (!this.validateDrugStructure(drug)) {
                    throw new Error(`Invalid drug structure at index ${index}`);
                }
            });
            
            // Backup current data
            const backup = { ...this.data };
            
            try {
                // Import new data
                this.data = importedData;
                this.saveData();
                return { success: true, imported: importedData.drugs.length };
            } catch (saveError) {
                // Restore backup on save failure
                this.data = backup;
                throw new Error('Failed to save imported data');
            }
            
        } catch (error) {
            throw new Error(`Import failed: ${error.message}`);
        }
    }
    
    /**
     * Validate drug data structure
     */
    validateDrugStructure(drug) {
        const requiredFields = ['drugName', 'activeIngredient', 'companyName', 'indication', 'pdufaDate'];
        
        for (const field of requiredFields) {
            if (!drug.hasOwnProperty(field) || !drug[field]) {
                return false;
            }
        }
        
        // Validate date format
        if (isNaN(Date.parse(drug.pdufaDate))) {
            return false;
        }
        
        return true;
    }
    
    /**
     * Clear all data
     */
    clearAllData() {
        this.data = { drugs: [] };
        this.saveData();
    }
    
    /**
     * Generate unique ID
     */
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    /**
     * Backup data to file
     */
    backupToFile() {
        const dataStr = this.exportToJSON();
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `pdufa_backup_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    
    /**
     * Get data summary for reporting
     */
    getDataSummary() {
        const drugs = this.getAllDrugs();
        const now = new Date();
        
        const summary = {
            totalEntries: drugs.length,
            ndaCount: drugs.filter(d => d.type === 'NDA').length,
            sndaCount: drugs.filter(d => d.type === 'sNDA').length,
            upcomingCount: drugs.filter(d => new Date(d.pdufaDate) > now).length,
            pastDueCount: drugs.filter(d => new Date(d.pdufaDate) < now).length,
            lastUpdated: this.getLastUpdateTime(),
            therapeuticAreaCounts: {}
        };
        
        // Count by therapeutic areas
        drugs.forEach(drug => {
            if (drug.therapeuticArea) {
                const area = drug.therapeuticArea.replace(/_/g, ' ');
                summary.therapeuticAreaCounts[area] = 
                    (summary.therapeuticAreaCounts[area] || 0) + 1;
            }
        });
        
        return summary;
    }
    
    /**
     * Get last update time
     */
    getLastUpdateTime() {
        const drugs = this.getAllDrugs();
        if (drugs.length === 0) return null;
        
        const lastUpdate = drugs.reduce((latest, drug) => {
            const drugUpdate = new Date(drug.updatedAt || drug.createdAt);
            return drugUpdate > latest ? drugUpdate : latest;
        }, new Date(0));
        
        return lastUpdate.toISOString();
    }
    
    /**
     * Update drug status (approved/CRL)
     */
    updateDrugStatus(drugId, status, notes = '') {
        const drug = this.getDrug(drugId);
        if (!drug) return false;
        
        drug.status = status;
        drug.statusNotes = notes;
        drug.statusUpdatedAt = new Date().toISOString();
        
        this.saveDrug(drug);
        return true;
    }
    
    /**
     * Get drugs by status
     */
    getDrugsByStatus(status) {
        return this.data.drugs.filter(drug => drug.status === status);
    }
    
    /**
     * Calculate days until PDUFA
     */
    getDaysUntilPDUFA(drug) {
        const today = new Date();
        const pdufaDate = new Date(drug.pdufaDate);
        const diffTime = pdufaDate - today;
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }
    
    /**
     * Get overdue PDUFAs
     */
    getOverduePDUFAs() {
        const today = new Date().toISOString().split('T')[0];
        return this.data.drugs.filter(drug => {
            return drug.pdufaDate < today && !drug.status;
        });
    }
}

// Export for use in other modules
if (typeof window !== 'undefined') {
    window.DataManager = DataManager;
}
