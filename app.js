/**
 * QuickBill Pro - Smart Billing & Invoice Generator
 * JavaScript Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements Selectors
    const customerNameInput = document.getElementById('customer-name');
    const itemCountInput = document.getElementById('item-count');
    const itemsListContainer = document.getElementById('items-list-container');
    const addItemBtn = document.getElementById('add-item-btn');
    const clearFormBtn = document.getElementById('clear-form-btn');
    const downloadPdfBtn = document.getElementById('download-pdf-btn');
    const printBillBtn = document.getElementById('print-bill-btn');
    
    // Header & Meta Selectors
    const currentDateBadge = document.getElementById('current-date-badge');
    const invoiceNoVal = document.getElementById('invoice-no-val');
    const invoiceDateVal = document.getElementById('invoice-date-val');
    const invoiceDueVal = document.getElementById('invoice-due-val');
    
    // Preview Invoice Selectors
    const receiptCustomerName = document.getElementById('receipt-customer-name');
    const receiptTableBody = document.getElementById('receipt-table-body');
    const receiptSubtotal = document.getElementById('receipt-subtotal');
    const receiptTax = document.getElementById('receipt-tax');
    const receiptGrandTotal = document.getElementById('receipt-grand-total');
    const itemsBadge = document.getElementById('items-badge');
    const toastContainer = document.getElementById('toast-container');

    // Global variables
    let invoiceNumber = '';

    // ==========================================================================
    // Initialization & Startup Configuration
    // ==========================================================================
    function init() {
        // Set dates
        const today = new Date();
        const formattedDate = formatDate(today);
        currentDateBadge.innerText = `System Date: ${formattedDate}`;
        invoiceDateVal.innerText = formattedDate;
        invoiceDueVal.innerText = formattedDate;

        // Generate dynamic invoice number
        invoiceNumber = generateInvoiceNumber();
        invoiceNoVal.innerText = invoiceNumber;

        // Populate initial single item row
        createRow();
        updateItemsBadge();
        updateReceiptPreview();

        // Register core event listeners
        registerGlobalEventListeners();
        
        // Success startup notification
        showToast('System Ready', 'Billing gateway initialized.', 'success');
    }

    // Format Date: DD-MMM-YYYY
    function formatDate(date) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const day = String(date.getDate()).padStart(2, '0');
        const monthName = months[date.getMonth()];
        const year = date.getFullYear();
        return `${day}-${monthName}-${year}`;
    }

    // Generate custom serial Invoice Number
    function generateInvoiceNumber() {
        const randomSerial = Math.floor(1000 + Math.random() * 9000);
        const currentYear = new Date().getFullYear();
        return `INV-${currentYear}-${randomSerial}`;
    }

    // ==========================================================================
    // Dynamic Row Generation & Synchronization
    // ==========================================================================
    
    // Create a row DOM element and append it
    function createRow(name = '', qty = 1, price = 0) {
        const row = document.createElement('div');
        row.className = 'item-row';
        
        row.innerHTML = `
            <input type="text" class="item-input" placeholder="Product / Service Name" value="${name}">
            <input type="number" class="item-qty" min="1" step="1" value="${qty}">
            <input type="number" class="item-price" min="0" step="0.01" placeholder="0.00" value="${price > 0 ? price : ''}">
            <span class="item-amount">₹0.00</span>
            <button type="button" class="btn-trash" title="Delete Row">
                <i class="fa-regular fa-trash-can"></i>
            </button>
        `;

        // Add events inside the row inputs for instant calculation & preview sync
        const nameInput = row.querySelector('.item-input');
        const qtyInput = row.querySelector('.item-qty');
        const priceInput = row.querySelector('.item-price');
        const deleteBtn = row.querySelector('.btn-trash');

        // Setup real-time listeners for updates
        [nameInput, qtyInput, priceInput].forEach(input => {
            input.addEventListener('input', () => {
                calculateRowAmount(row);
                updateReceiptPreview();
            });
        });

        // Delete row handler
        deleteBtn.addEventListener('click', () => {
            removeRow(row);
        });

        itemsListContainer.appendChild(row);
        calculateRowAmount(row);
        return row;
    }

    // Calculate individual row Amount: Qty * Unit Price
    function calculateRowAmount(row) {
        const qtyInput = row.querySelector('.item-qty');
        const priceInput = row.querySelector('.item-price');
        const amountSpan = row.querySelector('.item-amount');

        const qty = parseInt(qtyInput.value) || 0;
        const price = parseFloat(priceInput.value) || 0;
        const amount = qty * price;

        amountSpan.innerText = `₹${amount.toFixed(2)}`;
        return amount;
    }

    // Safe deletion with animations
    function removeRow(row) {
        // Ensure there's always at least one row
        const allRows = itemsListContainer.querySelectorAll('.item-row');
        if (allRows.length <= 1) {
            showToast('Action Restrained', 'An invoice requires at least one billing item.', 'warning');
            return;
        }

        row.classList.add('removing');
        row.addEventListener('animationend', () => {
            row.remove();
            
            // Sync with "Number of Items" input
            const activeCount = itemsListContainer.querySelectorAll('.item-row').length;
            itemCountInput.value = activeCount;

            updateItemsBadge();
            updateReceiptPreview();
            showToast('Row Removed', 'Billing line item deleted.', 'info');
        });
    }

    // Sync input count with rows
    function handleItemCountChange() {
        let count = parseInt(itemCountInput.value);
        
        // Validation boundary checks
        if (isNaN(count) || count < 1) {
            count = 1;
            itemCountInput.value = 1;
        } else if (count > 50) {
            count = 50;
            itemCountInput.value = 50;
            showToast('Limit Reached', 'Maximum capacity of 50 items allowed per invoice.', 'warning');
        }

        const currentRows = itemsListContainer.querySelectorAll('.item-row');
        const diff = count - currentRows.length;

        if (diff > 0) {
            // Add rows
            for (let i = 0; i < diff; i++) {
                createRow();
            }
            showToast('Rows Added', `Added ${diff} new row(s) to match requested item count.`, 'info');
        } else if (diff < 0) {
            // Remove rows from the end
            const rowsToRemove = Array.from(currentRows).slice(diff);
            rowsToRemove.forEach(row => row.remove());
            showToast('Rows Cleaned', `Removed ${Math.abs(diff)} row(s) to match requested item count.`, 'info');
        }

        updateItemsBadge();
        updateReceiptPreview();
    }

    // Add Item button handler
    function handleAddItemClick() {
        createRow();
        const activeCount = itemsListContainer.querySelectorAll('.item-row').length;
        itemCountInput.value = activeCount;
        
        updateItemsBadge();
        updateReceiptPreview();
        
        // Scroll the list to bottom to show newly created item
        itemsListContainer.scrollTop = itemsListContainer.scrollHeight;
    }

    // Update Items badge display
    function updateItemsBadge() {
        const count = itemsListContainer.querySelectorAll('.item-row').length;
        itemsBadge.innerText = `${count} Item${count > 1 ? 's' : ''}`;
    }

    // ==========================================================================
    // Billing Calculations & Preview Synchronization
    // ==========================================================================
    function updateReceiptPreview() {
        // 1. Sync Customer Name
        const nameVal = customerNameInput.value.trim();
        receiptCustomerName.innerText = nameVal || 'Valued Customer';
        
        // 2. Clear receipt table contents and reconstruct
        receiptTableBody.innerHTML = '';
        const rows = itemsListContainer.querySelectorAll('.item-row');
        
        let subtotal = 0;

        rows.forEach((row, index) => {
            const name = row.querySelector('.item-input').value.trim() || `Item #${index + 1}`;
            const qty = parseInt(row.querySelector('.item-qty').value) || 0;
            const price = parseFloat(row.querySelector('.item-price').value) || 0;
            const amount = qty * price;

            subtotal += amount;

            // Append row to preview table
            const tableRow = document.createElement('tr');
            tableRow.innerHTML = `
                <td class="text-left font-semibold">${name}</td>
                <td class="text-center">${qty}</td>
                <td class="text-right">₹${price.toFixed(2)}</td>
                <td class="text-right bold">₹${amount.toFixed(2)}</td>
            `;
            receiptTableBody.appendChild(tableRow);
        });

        // 3. Tax & Grand calculations
        const taxRate = 0.05; // 5%
        const taxAmount = subtotal * taxRate;
        const grandTotal = subtotal + taxAmount;

        // 4. Populate receipt sum nodes
        receiptSubtotal.innerText = `₹${subtotal.toFixed(2)}`;
        receiptTax.innerText = `₹${taxAmount.toFixed(2)}`;
        receiptGrandTotal.innerText = `₹${grandTotal.toFixed(2)}`;
    }

    // ==========================================================================
    // Interactive Event Registrations & Custom Commands
    // ==========================================================================
    function registerGlobalEventListeners() {
        // React instantly to Customer Name typing
        customerNameInput.addEventListener('input', () => {
            updateReceiptPreview();
        });

        // Sync inputs list on dynamic items count modification
        itemCountInput.addEventListener('change', handleItemCountChange);
        
        // Add row trigger
        addItemBtn.addEventListener('click', handleAddItemClick);

        // Reset/Clear application form data
        clearFormBtn.addEventListener('click', handleClearForm);

        // Print handler
        printBillBtn.addEventListener('click', handlePrintBill);

        // Export PDF handler
        downloadPdfBtn.addEventListener('click', handleDownloadPdf);
    }

    // Clear form callback
    function handleClearForm() {
        customerNameInput.value = '';
        itemCountInput.value = 1;
        
        // Clear all item rows
        itemsListContainer.innerHTML = '';
        
        // Create one clean row
        createRow();
        updateItemsBadge();
        
        // Regenerate Invoice Serial
        invoiceNumber = generateInvoiceNumber();
        invoiceNoVal.innerText = invoiceNumber;

        updateReceiptPreview();
        showToast('Form Reset', 'All inputs cleared and serial regenerated.', 'success');
    }

    // Dynamic Validation Check before generating output documents
    function validateFormInputs() {
        const customerName = customerNameInput.value.trim();
        if (!customerName) {
            showToast('Validation Failed', 'Customer Name is required to generate bills.', 'danger');
            customerNameInput.focus();
            customerNameInput.style.borderColor = 'var(--danger-color)';
            setTimeout(() => {
                customerNameInput.style.borderColor = 'var(--border-color)';
            }, 3000);
            return false;
        }

        const rows = itemsListContainer.querySelectorAll('.item-row');
        let isValid = true;

        rows.forEach((row, index) => {
            const nameInput = row.querySelector('.item-input');
            const qtyInput = row.querySelector('.item-qty');
            const priceInput = row.querySelector('.item-price');

            if (!nameInput.value.trim()) {
                showToast('Validation Failed', `Item #${index + 1} is missing a description name.`, 'danger');
                nameInput.focus();
                isValid = false;
                return;
            }

            const qty = parseInt(qtyInput.value);
            if (isNaN(qty) || qty <= 0) {
                showToast('Validation Failed', `Item #${index + 1} must have a valid quantity of 1 or more.`, 'danger');
                qtyInput.focus();
                isValid = false;
                return;
            }

            const price = parseFloat(priceInput.value);
            if (isNaN(price) || price < 0) {
                showToast('Validation Failed', `Item #${index + 1} must have a price (minimum 0).`, 'danger');
                priceInput.focus();
                isValid = false;
                return;
            }
        });

        return isValid;
    }

    // Print Bill Action Trigger
    function handlePrintBill() {
        if (!validateFormInputs()) return;

        showToast('Preparing Printer', 'Formatting receipt layout. Spawning browser print...', 'info');
        
        // Small delay to allow the toast to render and complete visually
        setTimeout(() => {
            window.print();
        }, 300);
    }

    // Download PDF Action Trigger
    function handleDownloadPdf() {
        if (!validateFormInputs()) return;

        showToast('Generating PDF', 'Processing document layout. Downloading file...', 'info');

        const invoiceElement = document.getElementById('invoice-receipt');
        const customerNameStr = customerNameInput.value.trim().replace(/\s+/g, '_');
        
        const opt = {
            margin:       [10, 10, 10, 10],
            filename:     `Invoice_${invoiceNumber}_${customerNameStr}.pdf`,
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { 
                scale: 2.5, 
                useCORS: true, 
                letterRendering: true,
                logging: false
            },
            jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        // Invoke html2pdf library
        html2pdf()
            .set(opt)
            .from(invoiceElement)
            .save()
            .then(() => {
                showToast('PDF Exported', 'Invoice document downloaded successfully.', 'success');
            })
            .catch(err => {
                console.error(err);
                showToast('PDF Export Failed', 'An error occurred during PDF generation.', 'danger');
            });
    }

    // ==========================================================================
    // Toast Notification Banner Utility
    // ==========================================================================
    function showToast(title, message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let iconClass = 'fa-solid fa-circle-info';
        if (type === 'success') iconClass = 'fa-solid fa-circle-check';
        if (type === 'warning') iconClass = 'fa-solid fa-triangle-exclamation';
        if (type === 'danger') iconClass = 'fa-solid fa-circle-xmark';

        toast.innerHTML = `
            <i class="${iconClass}"></i>
            <div class="toast-content">
                <span class="toast-title">${title}</span>
                <span class="toast-message">${message}</span>
            </div>
        `;

        toastContainer.appendChild(toast);

        // Auto remove toast after 3 seconds
        setTimeout(() => {
            toast.classList.add('removing');
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }, 3000);
    }

    // Start App!
    init();
});
