/**
 * Drug Card Manager for PDUFA Dashboard
 * Handles creation and management of drug information cards
 */

class DrugCardManager {
    constructor() {
        this.init();
    }
    
    /**
     * Initialize drug card manager
     */
    init() {
        this.addCardStyles();
    }
    
    /**
     * Create a drug card element
     */
    static createCard(drug, dashboardInstance) {
        const card = document.createElement('div');
        card.className = 'drug-card';
        card.dataset.drugId = drug.id;
        
        // Determine card urgency based on PDUFA date
        const urgencyClass = DrugCardManager.getUrgencyClass(drug.pdufaDate);
        if (urgencyClass) {
            card.classList.add(urgencyClass);
        }
        
        card.innerHTML = DrugCardManager.generateCardHTML(drug);
        
        // Bind card events
        DrugCardManager.bindCardEvents(card, drug, dashboardInstance);
        
        return card;
    }
    
    /**
     * Generate HTML content for drug card
     */
    static generateCardHTML(drug) {
        const pdufaStatus = DrugCardManager.getPDUFAStatus(drug.pdufaDate);
        const designationTags = DrugCardManager.generateDesignationTags(drug.designations || []);
        const linkedNDAInfo = DrugCardManager.getLinkedNDAInfo(drug);
        
        return `
            <div class="drug-card-header">
                <div class="drug-card-title">${DrugCardManager.escapeHtml(drug.drugName)}</div>
                <div class="drug-card-company">${DrugCardManager.escapeHtml(drug.companyName)}</div>
                <div class="drug-card-type ${drug.type?.toLowerCase() || ''}">${drug.type || 'N/A'}</div>
                ${drug.status ? `<div class="drug-status status-${drug.status.toLowerCase()}">${drug.status}</div>` : ''}
            </div>
            
            <div class="drug-card-body">
                <div class="pdufa-date ${pdufaStatus.class}">
                    <div class="pdufa-date-label">PDUFA Date</div>
                    <div class="pdufa-date-value">${DrugCardManager.formatDate(drug.pdufaDate)}</div>
                    <div class="pdufa-countdown">${pdufaStatus.text}</div>
                </div>
                
                <div class="drug-info-grid">
                    <div class="drug-info-item">
                        <div class="drug-info-label">Active Ingredient</div>
                        <div class="drug-info-value">${DrugCardManager.escapeHtml(drug.activeIngredient || 'N/A')}</div>
                    </div>
                    
                    <div class="drug-info-item">
                        <div class="drug-info-label">Category</div>
                        <div class="drug-info-value">${DrugCardManager.formatCategory(drug.category)}</div>
                    </div>
                    
                    <div class="drug-info-item">
                        <div class="drug-info-label">Therapeutic Area</div>
                        <div class="drug-info-value">${DrugCardManager.formatTherapeuticArea(drug.therapeuticArea)}</div>
                    </div>
                    
                    <div class="drug-info-item">
                        <div class="drug-info-label">Route of Administration</div>
                        <div class="drug-info-value">${DrugCardManager.escapeHtml(drug.routeOfAdministration || 'N/A')}</div>
                    </div>
                    
                    <div class="drug-info-item">
                        <div class="drug-info-label">Dosage Form</div>
                        <div class="drug-info-value">${DrugCardManager.escapeHtml(drug.dosageForm || 'N/A')}</div>
                    </div>
                    
                    <div class="drug-info-item">
                        <div class="drug-info-label">Strength</div>
                        <div class="drug-info-value">${DrugCardManager.escapeHtml(drug.strength || 'N/A')}</div>
                    </div>
                    
                    <div class="drug-info-item">
                        <div class="drug-info-label">Dosing Regimen</div>
                        <div class="drug-info-value">${DrugCardManager.escapeHtml(drug.dosingRegimen || 'N/A')}</div>
                    </div>
                    
                    <div class="drug-info-item">
                        <div class="drug-info-label">Peak Sales</div>
                        <div class="drug-info-value">${DrugCardManager.formatCurrency(drug.peakSales)}</div>
                    </div>
                    
                    <div class="drug-indication">
                        <div class="drug-info-label">Indication</div>
                        <div class="drug-info-value">${DrugCardManager.escapeHtml(drug.indication || 'N/A')}</div>
                    </div>
                    
                    ${linkedNDAInfo ? `
                        <div class="linked-nda-info">
                            <div class="drug-info-label">Linked NDA</div>
                            <div class="drug-info-value">${linkedNDAInfo}</div>
                        </div>
                    ` : ''}
                    
                    ${drug.comments ? `
                        <div class="drug-comments">
                            <div class="drug-info-label">Comments</div>
                            <div class="drug-info-value">${DrugCardManager.escapeHtml(drug.comments)}</div>
                        </div>
                    ` : ''}
                </div>
                
                ${designationTags ? `
                    <div class="designation-tags">
                        ${designationTags}
                    </div>
                ` : ''}
                
                <div class="drug-card-actions">
                    <button class="btn btn-sm btn-secondary edit-drug-btn" data-drug-id="${drug.id}">
                        <i class="fas fa-edit"></i>
                        Edit
                    </button>
                    <button class="btn btn-sm btn-warning update-status-btn" data-drug-id="${drug.id}">
                        <i class="fas fa-check-circle"></i>
                        Update Status
                    </button>
                    <button class="btn btn-sm btn-danger delete-drug-btn" data-drug-id="${drug.id}">
                        <i class="fas fa-trash"></i>
                        Delete
                    </button>
                </div>
            </div>
        `;
    }
    
    /**
     * Get PDUFA status information
     */
    static getPDUFAStatus(pdufaDate) {
        if (!pdufaDate) {
            return { class: '', text: 'No date set' };
        }
        
        const today = new Date();
        const pdufa = new Date(pdufaDate);
        const diffTime = pdufa - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) {
            return {
                class: 'overdue',
                text: `${Math.abs(diffDays)} days overdue`
            };
        } else if (diffDays === 0) {
            return {
                class: 'today',
                text: 'Due today'
            };
        } else if (diffDays <= 7) {
            return {
                class: 'urgent',
                text: `${diffDays} days remaining`
            };
        } else if (diffDays <= 30) {
            return {
                class: 'warning',
                text: `${diffDays} days remaining`
            };
        } else {
            return {
                class: 'normal',
                text: `${diffDays} days remaining`
            };
        }
    }
    
    /**
     * Get urgency class for card styling
     */
    static getUrgencyClass(pdufaDate) {
        if (!pdufaDate) return null;
        
        const today = new Date();
        const pdufa = new Date(pdufaDate);
        const diffDays = Math.ceil((pdufa - today) / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) return 'card-overdue';
        if (diffDays <= 7) return 'card-urgent';
        if (diffDays <= 30) return 'card-warning';
        return null;
    }
    
    /**
     * Generate designation tags HTML
     */
    static generateDesignationTags(designations) {
        if (!designations || designations.length === 0) {
            return '';
        }
        
        return designations.map(designation => {
            const tagClass = DrugCardManager.getDesignationTagClass(designation);
            return `<span class="designation-tag ${tagClass}">${DrugCardManager.escapeHtml(designation)}</span>`;
        }).join('');
    }
    
    /**
     * Get designation tag CSS class
     */
    static getDesignationTagClass(designation) {
        const classMap = {
            'Priority Review': 'priority',
            'Fast Track Designation': 'fast-track',
            'Breakthrough Therapy Designation': 'breakthrough',
            'Orphan Drug Designation': 'orphan',
            'Rare Pediatric Disease Designation': 'rare-pediatric',
            'Standard Review': 'standard'
        };
        
        return classMap[designation] || 'standard';
    }
    
    /**
     * Format category name for display
     */
    static formatCategory(category) {
        if (!category) return 'N/A';
        
        const categoryMap = {
            'nce': 'NCE (New Chemical Entity)',
            'new-salt': 'New Salt',
            'new-dosage': 'New Dosage Form',
            'new-combination': 'New Combination',
            'new-indication': 'New Indication',
            'new-strength': 'New Strength',
            'new-route-dosage': 'New Route / Dosage Form',
            'new-dose-regimen': 'New Dose / Regimen',
            'new-population': 'New Population'
        };
        
        return categoryMap[category] || category;
    }
    
    /**
     * Format therapeutic area for display
     */
    static formatTherapeuticArea(area) {
        if (!area) return 'N/A';
        
        return area.replace(/_/g, ' ')
                  .split(' ')
                  .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                  .join(' ');
    }
    
    /**
     * Format currency value
     */
    static formatCurrency(value) {
        if (!value || value === 0) return 'N/A';
        
        if (value >= 1000000000) {
            return `$${(value / 1000000000).toFixed(1)}B`;
        } else if (value >= 1000000) {
            return `$${(value / 1000000).toFixed(1)}M`;
        } else if (value >= 1000) {
            return `$${(value / 1000).toFixed(1)}K`;
        } else {
            return `$${value.toLocaleString()}`;
        }
    }
    
    /**
     * Format date for display
     */
    static formatDate(dateString) {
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
    
    /**
     * Get linked NDA information
     */
    static getLinkedNDAInfo(drug) {
        if (drug.type !== 'sNDA' || !drug.linkedNda) {
            return null;
        }
        
        // This would typically fetch from the data manager
        // For now, just show the linked NDA ID
        return `NDA ID: ${drug.linkedNda}`;
    }
    
    /**
     * Escape HTML to prevent XSS
     */
    static escapeHtml(text) {
        if (!text) return '';
        
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    /**
     * Bind events to drug card
     */
    static bindCardEvents(card, drug, dashboardInstance) {
        // Edit button
        const editBtn = card.querySelector('.edit-drug-btn');
        if (editBtn) {
            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (dashboardInstance && typeof dashboardInstance.openDrugModal === 'function') {
                    dashboardInstance.openDrugModal(drug);
                }
            });
        }
        
        // Update status button
        const statusBtn = card.querySelector('.update-status-btn');
        if (statusBtn) {
            statusBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                DrugCardManager.showStatusUpdateModal(drug, dashboardInstance);
            });
        }
        
        // Delete button
        const deleteBtn = card.querySelector('.delete-drug-btn');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                DrugCardManager.confirmDelete(drug, dashboardInstance);
            });
        }
        
        // Card click for details
        card.addEventListener('click', () => {
            DrugCardManager.showDrugDetails(drug, dashboardInstance);
        });
        
        // Add hover effects
        DrugCardManager.addHoverEffects(card);
    }
    
    /**
     * Show status update modal
     */
    static showStatusUpdateModal(drug, dashboardInstance) {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Update Drug Status</h3>
                    <button class="modal-close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="status-update-content">
                        <h4>${DrugCardManager.escapeHtml(drug.drugName)}</h4>
                        <p>PDUFA Date: ${DrugCardManager.formatDate(drug.pdufaDate)}</p>
                        
                        <div class="status-options">
                            <button class="btn btn-success status-option" data-status="Approved">
                                <i class="fas fa-check-circle"></i>
                                Mark as Approved
                            </button>
                            <button class="btn btn-warning status-option" data-status="CRL">
                                <i class="fas fa-exclamation-triangle"></i>
                                Mark as CRL (Complete Response Letter)
                            </button>
                            <button class="btn btn-info status-option" data-status="Pending">
                                <i class="fas fa-clock"></i>
                                Mark as Pending
                            </button>
                        </div>
                        
                        <div class="form-group mt-lg">
                            <label for="status-notes">Status Notes</label>
                            <textarea id="status-notes" placeholder="Add any additional notes about the status update..."></textarea>
                        </div>
                    </div>
                    
                    <div class="modal-footer">
                        <button class="btn btn-secondary cancel-status">Cancel</button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Bind modal events
        modal.querySelector('.modal-close').addEventListener('click', () => {
            document.body.removeChild(modal);
        });
        
        modal.querySelector('.cancel-status').addEventListener('click', () => {
            document.body.removeChild(modal);
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        });
        
        // Status option buttons
        modal.querySelectorAll('.status-option').forEach(btn => {
            btn.addEventListener('click', () => {
                const status = btn.dataset.status;
                const notes = modal.querySelector('#status-notes').value;
                
                if (dashboardInstance && dashboardInstance.dataManager) {
                    dashboardInstance.dataManager.updateDrugStatus(drug.id, status, notes);
                    dashboardInstance.loadResults();
                    dashboardInstance.showSuccessMessage(`Drug status updated to: ${status}`);
                }
                
                document.body.removeChild(modal);
            });
        });
    }
    
    /**
     * Confirm drug deletion
     */
    static confirmDelete(drug, dashboardInstance) {
        const confirmMessage = `Are you sure you want to delete "${drug.drugName}"? This action cannot be undone.`;
        
        if (confirm(confirmMessage)) {
            if (dashboardInstance && dashboardInstance.dataManager) {
                dashboardInstance.dataManager.deleteDrug(drug.id);
                dashboardInstance.loadResults();
                dashboardInstance.showSuccessMessage('Drug entry deleted successfully.');
            }
        }
    }
    
    /**
     * Show drug details modal
     */
    static showDrugDetails(drug, dashboardInstance) {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content drug-details-modal">
                <div class="modal-header">
                    <h3>Drug Details</h3>
                    <button class="modal-close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    ${DrugCardManager.generateDetailedView(drug)}
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Bind close events
        modal.querySelector('.modal-close').addEventListener('click', () => {
            document.body.removeChild(modal);
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        });
        
        // Add ESC key support
        const escHandler = (e) => {
            if (e.key === 'Escape') {
                document.body.removeChild(modal);
                document.removeEventListener('keydown', escHandler);
            }
        };
        document.addEventListener('keydown', escHandler);
    }
    
    /**
     * Generate detailed view for drug
     */
    static generateDetailedView(drug) {
        const pdufaStatus = DrugCardManager.getPDUFAStatus(drug.pdufaDate);
        const designationTags = DrugCardManager.generateDesignationTags(drug.designations || []);
        
        return `
            <div class="drug-details-content">
                <div class="drug-header">
                    <h2>${DrugCardManager.escapeHtml(drug.drugName)}</h2>
                    <div class="drug-type-badge ${drug.type?.toLowerCase()}">${drug.type}</div>
                </div>
                
                <div class="details-grid">
                    <div class="detail-section">
                        <h4>Basic Information</h4>
                        <div class="detail-row">
                            <span class="detail-label">Active Ingredient:</span>
                            <span class="detail-value">${DrugCardManager.escapeHtml(drug.activeIngredient)}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Company:</span>
                            <span class="detail-value">${DrugCardManager.escapeHtml(drug.companyName)}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Category:</span>
                            <span class="detail-value">${DrugCardManager.formatCategory(drug.category)}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Therapeutic Area:</span>
                            <span class="detail-value">${DrugCardManager.formatTherapeuticArea(drug.therapeuticArea)}</span>
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h4>Drug Properties</h4>
                        <div class="detail-row">
                            <span class="detail-label">Route of Administration:</span>
                            <span class="detail-value">${DrugCardManager.escapeHtml(drug.routeOfAdministration || 'N/A')}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Dosage Form:</span>
                            <span class="detail-value">${DrugCardManager.escapeHtml(drug.dosageForm || 'N/A')}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Strength:</span>
                            <span class="detail-value">${DrugCardManager.escapeHtml(drug.strength || 'N/A')}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Dosing Regimen:</span>
                            <span class="detail-value">${DrugCardManager.escapeHtml(drug.dosingRegimen || 'N/A')}</span>
                        </div>
                    </div>
                    
                    <div class="detail-section full-width">
                        <h4>Indication</h4>
                        <p>${DrugCardManager.escapeHtml(drug.indication)}</p>
                    </div>
                    
                    <div class="detail-section">
                        <h4>PDUFA Information</h4>
                        <div class="detail-row">
                            <span class="detail-label">PDUFA Date:</span>
                            <span class="detail-value">${DrugCardManager.formatDate(drug.pdufaDate)}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Status:</span>
                            <span class="detail-value ${pdufaStatus.class}">${pdufaStatus.text}</span>
                        </div>
                        ${drug.peakSales ? `
                            <div class="detail-row">
                                <span class="detail-label">Peak Sales:</span>
                                <span class="detail-value">${DrugCardManager.formatCurrency(drug.peakSales)}</span>
                            </div>
                        ` : ''}
                    </div>
                    
                    ${designationTags ? `
                        <div class="detail-section">
                            <h4>FDA Designations</h4>
                            <div class="designation-tags">
                                ${designationTags}
                            </div>
                        </div>
                    ` : ''}
                    
                    ${drug.comments ? `
                        <div class="detail-section full-width">
                            <h4>Comments</h4>
                            <p>${DrugCardManager.escapeHtml(drug.comments)}</p>
                        </div>
                    ` : ''}
                    
                    <div class="detail-section full-width">
                        <h4>Record Information</h4>
                        <div class="detail-row">
                            <span class="detail-label">Created:</span>
                            <span class="detail-value">${DrugCardManager.formatDate(drug.createdAt)}</span>
                        </div>
                        ${drug.updatedAt && drug.updatedAt !== drug.createdAt ? `
                            <div class="detail-row">
                                <span class="detail-label">Last Updated:</span>
                                <span class="detail-value">${DrugCardManager.formatDate(drug.updatedAt)}</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }
    
    /**
     * Add hover effects to card
     */
    static addHoverEffects(card) {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-2px)';
            card.style.transition = 'transform 0.2s ease-in-out';
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0)';
        });
    }
    
    /**
     * Add card-specific styles
     */
    addCardStyles() {
        if (document.getElementById('drug-card-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'drug-card-styles';
        style.textContent = `
            .drug-card.card-urgent {
                border-left: 4px solid var(--error-color);
            }
            
            .drug-card.card-warning {
                border-left: 4px solid var(--warning-color);
            }
            
            .drug-card.card-overdue {
                border-left: 4px solid var(--error-color);
                background-color: #fef2f2;
            }
            
            .pdufa-date.overdue {
                background-color: #fef2f2;
                border-color: var(--error-color);
            }
            
            .pdufa-date.urgent {
                background-color: #fff7ed;
                border-color: var(--warning-color);
            }
            
            .pdufa-date.today {
                background-color: #fef3c7;
                border-color: var(--warning-color);
                animation: pulse 2s infinite;
            }
            
            .pdufa-countdown {
                font-size: var(--font-size-xs);
                color: var(--gray-600);
                margin-top: var(--spacing-xs);
            }
            
            .overdue .pdufa-countdown {
                color: var(--error-color);
                font-weight: 600;
            }
            
            .urgent .pdufa-countdown {
                color: var(--warning-color);
                font-weight: 600;
            }
            
            .drug-status {
                position: absolute;
                top: var(--spacing-sm);
                left: var(--spacing-sm);
                padding: var(--spacing-xs) var(--spacing-sm);
                border-radius: var(--border-radius-sm);
                font-size: var(--font-size-xs);
                font-weight: 600;
            }
            
            .status-approved {
                background-color: var(--success-color);
                color: var(--white);
            }
            
            .status-crl {
                background-color: var(--error-color);
                color: var(--white);
            }
            
            .status-pending {
                background-color: var(--warning-color);
                color: var(--white);
            }
            
            .drug-type.nda {
                background-color: var(--primary-color);
            }
            
            .drug-type.snda {
                background-color: var(--accent-color);
            }
            
            .btn-sm {
                padding: var(--spacing-xs) var(--spacing-sm);
                font-size: var(--font-size-xs);
            }
            
            .drug-details-modal .modal-content {
                max-width: 900px;
            }
            
            .details-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
                gap: var(--spacing-lg);
            }
            
            .detail-section {
                background-color: var(--gray-50);
                padding: var(--spacing-md);
                border-radius: var(--border-radius-md);
            }
            
            .detail-section.full-width {
                grid-column: 1 / -1;
            }
            
            .detail-section h4 {
                color: var(--primary-color);
                margin-bottom: var(--spacing-md);
                font-size: var(--font-size-lg);
                font-weight: 600;
                border-bottom: 1px solid var(--gray-200);
                padding-bottom: var(--spacing-xs);
            }
            
            .detail-row {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: var(--spacing-sm);
                padding: var(--spacing-xs) 0;
            }
            
            .detail-label {
                font-weight: 600;
                color: var(--gray-600);
                flex: 0 0 140px;
            }
            
            .detail-value {
                color: var(--gray-800);
                text-align: right;
                flex: 1;
            }
            
            .drug-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: var(--spacing-xl);
                padding-bottom: var(--spacing-lg);
                border-bottom: 2px solid var(--gray-200);
            }
            
            .drug-type-badge {
                padding: var(--spacing-sm) var(--spacing-md);
                border-radius: var(--border-radius-md);
                color: var(--white);
                font-weight: 600;
                font-size: var(--font-size-sm);
            }
            
            .drug-type-badge.nda {
                background-color: var(--primary-color);
            }
            
            .drug-type-badge.snda {
                background-color: var(--accent-color);
            }
            
            .status-options {
                display: grid;
                grid-template-columns: 1fr;
                gap: var(--spacing-md);
                margin: var(--spacing-lg) 0;
            }
            
            .status-option {
                justify-content: flex-start;
                text-align: left;
                padding: var(--spacing-md);
            }
            
            @media (max-width: 767px) {
                .details-grid {
                    grid-template-columns: 1fr;
                }
                
                .detail-row {
                    flex-direction: column;
                    align-items: flex-start;
                }
                
                .detail-label {
                    flex: none;
                    margin-bottom: var(--spacing-xs);
                }
                
                .detail-value {
                    text-align: left;
                }
                
                .drug-header {
                    flex-direction: column;
                    text-align: center;
                    gap: var(--spacing-md);
                }
            }
        `;
        
        document.head.appendChild(style);
    }
}

// Export for use in other modules
if (typeof window !== 'undefined') {
    window.DrugCardManager = DrugCardManager;
}
