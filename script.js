// Global variables for calculator state
let currentInput = '';      // Current number being input
let expression = '';        // Full mathematical expression
let result = 0;            // Current result
let history = [];          // Calculation history
let lastResult = null;     // Track if we just calculated

// DOM element references
const expressionEl = document.getElementById('expression');
const resultEl = document.getElementById('result');
const historyListEl = document.getElementById('historyList');

// ==================== THEME MANAGEMENT ====================

/**
 * Sets the calculator theme (light, dark, neon)
 * @param {string} theme - The theme name
 */
function setTheme(theme) {
    document.body.className = theme;
    localStorage.setItem('calculatorTheme', theme);
}

// Load saved theme on page load
const savedTheme = localStorage.getItem('calculatorTheme') || 'light';
setTheme(savedTheme);

// ==================== VISUAL EFFECTS ====================

/**
 * Creates a ripple effect on button click
 * @param {Event} event - The click event
 */
function createRipple(event) {
    const button = event.currentTarget;
    const circle = document.createElement("span");
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;

    // Position the ripple at click location
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - button.offsetLeft - radius}px`;
    circle.style.top = `${event.clientY - button.offsetTop - radius}px`;
    circle.classList.add("ripple");

    // Remove existing ripple and add new one
    const ripple = button.getElementsByClassName("ripple")[0];
    if (ripple) ripple.remove();

    button.appendChild(circle);
}

// Add ripple effect to all buttons
document.querySelectorAll('.btn').forEach(button => {
    button.addEventListener('click', createRipple);
});

// ==================== DISPLAY MANAGEMENT ====================

/**
 * Updates the calculator display with current expression and result
 */
function updateDisplay() {
    expressionEl.textContent = expression || '';
    resultEl.textContent = formatNumber(result);
    resultEl.classList.remove('error');
}

/**
 * Formats numbers for display with appropriate precision
 * @param {number} num - Number to format
 * @returns {string} Formatted number string
 */
function formatNumber(num) {
    if (typeof num !== 'number' || isNaN(num)) return '0';
    
    // Handle infinity
    if (num === Infinity) return '∞';
    if (num === -Infinity) return '-∞';
    
    // Use scientific notation for very large/small numbers
    if (Math.abs(num) > 1e12 || (Math.abs(num) < 1e-6 && num !== 0)) {
        return num.toExponential(6);
    }
    
    // Format with appropriate decimal places
    const str = num.toString();
    if (str.length > 12) {
        return parseFloat(num.toPrecision(10)).toString();
    }
    return str;
}

// ==================== INPUT HANDLING ====================

/**
 * Appends a number or constant to the current input
 * @param {string} num - Number or constant to append
 */
function appendNumber(num) {
    // Handle mathematical constants
    if (num === 'π') {
        currentInput += Math.PI;
        expression += 'π';
    } else if (num === 'e') {
        currentInput += Math.E;
        expression += 'e';
    } else {
        currentInput += num;
        expression += num;
    }
    
    // If we just calculated, start fresh with new number
    if (lastResult !== null) {
        currentInput = num;
        expression = num;
        lastResult = null;
    }
    
    updateDisplay();
}

/**
 * Appends an operator to the expression
 * @param {string} op - Operator to append
 */
function appendOperator(op) {
    // Allow negative sign at the beginning
    if (expression === '' && op === '-') {
        expression = op;
        currentInput = op;
        updateDisplay();
        return;
    }
    
    if (expression !== '') {
        // Replace operator if last character is already an operator
        const lastChar = expression.slice(-1);
        if (['+', '-', '*', '/', '^'].includes(lastChar)) {
            expression = expression.slice(0, -1) + op;
        } else {
            expression += op;
        }
        
        currentInput = '';
        lastResult = null;
        updateDisplay();
    }
}

/**
 * Appends a function (like sin, cos, etc.) to the expression
 * @param {string} func - Function to append
 */
function appendFunction(func) {
    // Clear previous result if we just calculated
    if (lastResult !== null) {
        expression = '';
        lastResult = null;
    }
    
    expression += func;
    updateDisplay();
}

/**
 * Toggles the sign of the current input (positive/negative)
 */
function toggleSign() {
    if (currentInput !== '') {
        if (currentInput.startsWith('-')) {
            // Remove negative sign
            currentInput = currentInput.slice(1);
            expression = expression.replace(/-([^+\-*/^()]*)$/, '$1');
        } else {
            // Add negative sign
            currentInput = '-' + currentInput;
            expression = expression.replace(/([^+\-*/^()]*)$/, '-$1');
        }
        updateDisplay();
    }
}

// ==================== CALCULATOR OPERATIONS ====================

/**
 * Clears all calculator state
 */
function clearAll() {
    currentInput = '';
    expression = '';
    result = 0;
    lastResult = null;
    updateDisplay();
}

/**
 * Clears the current entry only
 */
function clearEntry() {
    currentInput = '';
    result = 0;
    updateDisplay();
}

/**
 * Performs the calculation of the current expression
 */
function calculate() {
    if (expression === '') return;

    try {
        // Replace mathematical symbols with JavaScript equivalents
        let evalExpression = expression
            .replace(/π/g, Math.PI)           // Replace π with Math.PI
            .replace(/e/g, Math.E)            // Replace e with Math.E
            .replace(/sin\(/g, 'Math.sin(')   // Replace sin( with Math.sin(
            .replace(/cos\(/g, 'Math.cos(')   // Replace cos( with Math.cos(
            .replace(/tan\(/g, 'Math.tan(')   // Replace tan( with Math.tan(
            .replace(/log\(/g, 'Math.log10(') // Replace log( with Math.log10(
            .replace(/ln\(/g, 'Math.log(')    // Replace ln( with Math.log(
            .replace(/sqrt\(/g, 'Math.sqrt(') // Replace sqrt( with Math.sqrt(
            .replace(/\^/g, '**');            // Replace ^ with ** (power operator)

        // Safely evaluate the expression
        result = Function('"use strict"; return (' + evalExpression + ')')();
        
        // Check for invalid results
        if (isNaN(result)) {
            throw new Error('Invalid calculation');
        }

        // Add calculation to history
        addToHistory(expression + ' = ' + formatNumber(result));
        
        // Update display and prepare for next calculation
        lastResult = result;
        updateDisplay();
        
        currentInput = result.toString();
        expression = '';

    } catch (error) {
        // Display error with animation
        resultEl.textContent = 'Error';
        resultEl.classList.add('error');
        currentInput = '';
        expression = '';
    }
}

// ==================== HISTORY MANAGEMENT ====================

/**
 * Adds a calculation to the history
 * @param {string} calculation - The calculation string to add
 */
function addToHistory(calculation) {
    history.unshift(calculation);  // Add to beginning of array
    if (history.length > 10) {     // Keep only last 10 calculations
        history.pop();
    }
    updateHistoryDisplay();
}

/**
 * Updates the history display in the UI
 */
function updateHistoryDisplay() {
    historyListEl.innerHTML = '';
    history.forEach(item => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.textContent = item;
        
        // Make history items clickable to reuse calculations
        historyItem.onclick = () => {
            const parts = item.split(' = ');
            expression = parts[0];
            result = parseFloat(parts[1]) || 0;
            currentInput = result.toString();
            updateDisplay();
        };
        
        historyListEl.appendChild(historyItem);
    });
}

/**
 * Clears all calculation history
 */
function clearHistory() {
    history = [];
    updateHistoryDisplay();
}

// ==================== KEYBOARD SUPPORT ====================

/**
 * Handles keyboard input for calculator operations
 */
document.addEventListener('keydown', (e) => {
    // Numbers and decimal point
    if (e.key >= '0' && e.key <= '9' || e.key === '.') {
        appendNumber(e.key);
    }
    // Basic operators
    else if (['+', '-', '*', '/'].includes(e.key)) {
        appendOperator(e.key);
    }
    // Calculate (Enter or =)
    else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        calculate();
    }
    // Clear all (Escape or C)
    else if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') {
        clearAll();
    }
    // Clear entry (Backspace)
    else if (e.key === 'Backspace') {
        clearEntry();
    }
    // Parentheses
    else if (e.key === '(') {
        appendFunction('(');
    } else if (e.key === ')') {
        appendFunction(')');
    }
});

// ==================== INITIALIZATION ====================

// Initialize the display when page loads
updateDisplay();