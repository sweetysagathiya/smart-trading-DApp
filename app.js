// --- CONFIGURATION ---
const CONTRACT_ADDRESS = "0xYourDeployedContractAddressHere"; // REMIX REPLACE
const CONTRACT_ABI = [
    "function deposit() external payable",
    "function executeTrade(bool _isBuy, uint256 _amount, uint256 _price, string memory _aiSignalId, uint256 _confidenceScore, bool _isAITrade) external",
    "function balances(address user) view returns (uint256)"
];

// --- STATE ---
let provider, signer, contract;
let currentMockPrice = 124.50; // USD equivalent
let priceHistory = [];
let aiActiveSignal = { type: 'HOLD', confidence: 0, id: '' };

const MAX_HISTORY = 40;

// UI Elements
const connectBtn = document.getElementById("connect-btn");
const depositBtn = document.getElementById("deposit-btn");
const balanceDisplay = document.getElementById("balance-display");
const ethBalance = document.getElementById("eth-balance");

const livePriceEl = document.getElementById("live-price");
const aiSignalEl = document.getElementById("ai-signal");
const aiConfidenceEl = document.getElementById("ai-confidence");
const aiIdEl = document.getElementById("ai-id");

const btnApproveAI = document.getElementById("btn-approve-ai");
const btnManualBuy = document.getElementById("btn-manual-buy");
const btnManualSell = document.getElementById("btn-manual-sell");
const manualAmount = document.getElementById("manual-amount");
const manualPrice = document.getElementById("manual-price");

// --- INITIALIZATION ---
window.addEventListener("DOMContentLoaded", () => {
    initChart();
    
    // Start local simulation loops
    setInterval(updatePriceSimulation, 1500); // Update chart every 1.5s
    setInterval(runAIAlgorithm, 4500);       // Run AI logic every 4.5s
    
    if (typeof window.ethereum !== 'undefined') {
        provider = new ethers.providers.Web3Provider(window.ethereum);
        
        connectBtn.addEventListener("click", connectWallet);
        depositBtn.addEventListener("click", depositCapital);
        btnApproveAI.addEventListener("click", handleAITrade);
        
        btnManualBuy.addEventListener("click", () => handleManualTrade(true));
        btnManualSell.addEventListener("click", () => handleManualTrade(false));
        
        checkConnection();
    } else {
        showToast("Please install MetaMask to interact with DApp", "error");
    }
});

// --- ETHERS.JS LOGIC & SMART CONTRACT ---

async function checkConnection() {
    const accounts = await provider.listAccounts();
    if (accounts.length > 0) {
        setupSigner(accounts[0]);
    }
}

async function connectWallet() {
    try {
        const accounts = await provider.send("eth_requestAccounts", []);
        setupSigner(accounts[0]);
        showToast("Wallet Connected!");
    } catch (err) {
        console.error(err);
        showToast("Connection rejected", "error");
    }
}

function setupSigner(address) {
    signer = provider.getSigner();
    contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
    
    connectBtn.innerText = `${address.substring(0,6)}...${address.substring(38)}`;
    balanceDisplay.classList.remove("hidden");
    depositBtn.classList.remove("hidden");
    
    // Enable manual buttons
    btnManualBuy.disabled = false;
    btnManualSell.disabled = false;

    fetchBalance(address);
    setInterval(() => fetchBalance(address), 5000);
}

async function fetchBalance(address) {
    if(!contract) return;
    try {
        const bal = await contract.balances(address);
        // Format from Wei to ETH for display
        ethBalance.innerText = `${ethers.utils.formatEther(bal)} ETH`;
    } catch(err) {
        console.warn("Could not fetch balance. Check contract address.", err);
    }
}

async function depositCapital() {
    try {
        // Deposit 1 test ETH via contract
        const tx = await contract.deposit({ value: ethers.utils.parseEther("1.0") });
        showToast("Sending 1 ETH Deposit Tx...", "info");
        await tx.wait();
        showToast("Deposit Confirmed!", "success");
        fetchBalance(await signer.getAddress());
    } catch (err) {
        showToast("Deposit failed. Ensure you have Test ETH.", "error");
    }
}

/**
 * Handle execution of AI Trade on Blockchain
 * Verifies the AI Signal via the Smart Contract rules.
 */
async function handleAITrade() {
    if (!contract || aiActiveSignal.type === 'HOLD') return;

    const isBuy = aiActiveSignal.type === 'BUY';
    const amount = 10; // Fixed units for AI 
    // Convert float USD price to an integer for solidity (simulated Wei conversion)
    const solidityPrice = Math.floor(currentMockPrice * 1000); 

    try {
        btnApproveAI.innerText = "Processing...";
        btnApproveAI.disabled = true;

        showToast("Submitting AI Trade verification...", "info");

        // Calling logic: executeTrade(_isBuy, _amount, _price, _aiSignalId, _confidenceScore, _isAITrade)
        const tx = await contract.executeTrade(
            isBuy,
            amount,
            solidityPrice,
            aiActiveSignal.id,
            aiActiveSignal.confidence,
            true // _isAITrade = TRUE enforces the >70% confidence check on chain
        );
        
        await tx.wait();
        showToast("AI Trade Executed On-Chain!", "success");

    } catch (err) {
        console.error(err);
        // Contract will throw an execution error if confidence < 70
        showToast("Trade Reverted: " + (err.reason || "AI Confidence Failed Contract Check!"), "error");
    } finally {
        btnApproveAI.innerText = "Approve AI Trade (Smart Contract Verified)";
        btnApproveAI.disabled = false;
    }
}

async function handleManualTrade(isBuy) {
    if(!contract) return;
    const amount = parseInt(manualAmount.value);
    const solidityPrice = Math.floor(currentMockPrice * 1000); 
    
    try {
        showToast(`Executing Manual ${isBuy ? 'BUY' : 'SELL'}...`, "info");
        // Manual trade bypasses AI constraint checks (_isAITrade = false)
        const tx = await contract.executeTrade(isBuy, amount, solidityPrice, "MANUAL", 0, false);
        await tx.wait();
        showToast("Manual Trade Confirmed!", "success");
    } catch (err) {
        showToast("Manual Trade Failed (Check ETH Balance)", "error");
    }
}

// --- CHART & SIMULATION LOGIC ---
let chartInstance;

function initChart() {
    const ctx = document.getElementById('priceChart').getContext('2d');
    
    // Fill initial history
    for(let i=0; i<MAX_HISTORY; i++) {
        priceHistory.push(currentMockPrice + (Math.random() - 0.5) * 5);
    }

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Array.from({length: MAX_HISTORY}, (_, i) => i),
            datasets: [{
                label: 'Price',
                data: priceHistory,
                borderColor: '#0ecb81',
                borderWidth: 2,
                tension: 0.1,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 0 },
            scales: {
                x: { display: false },
                y: { 
                    position: 'right',
                    grid: { color: '#2b3139' },
                    ticks: { color: '#848e9c' }
                }
            },
            plugins: { legend: { display: false } }
        }
    });
}

function updatePriceSimulation() {
    // Random Walk
    const volatility = 2.0;
    const change = (Math.random() - 0.5) * volatility;
    currentMockPrice += change;
    
    // UI Updates
    livePriceEl.innerText = `$${currentMockPrice.toFixed(2)}`;
    manualPrice.value = Math.floor(currentMockPrice * 1000);

    // Chart Updates
    priceHistory.push(currentMockPrice);
    if(priceHistory.length > MAX_HISTORY) priceHistory.shift();
    
    // Determine color based on trend
    const isUp = currentMockPrice >= priceHistory[priceHistory.length - 2];
    livePriceEl.style.color = isUp ? 'var(--buy-color)' : 'var(--sell-color)';
    chartInstance.data.datasets[0].borderColor = isUp ? '#0ecb81' : '#f6465d';
    
    chartInstance.update();
}

/**
 * JS-based "AI Algorithm".
 * Analyzes moving averages to spit out a Signal and a Confidence Score.
 */
function runAIAlgorithm() {
    const shortPeriod = 5;
    const longPeriod = 15;
    
    const sliceHistory = priceHistory.slice();
    if(sliceHistory.length < longPeriod) return;

    const shortAvg = sliceHistory.slice(-shortPeriod).reduce((a,b)=>a+b, 0) / shortPeriod;
    const longAvg = sliceHistory.slice(-longPeriod).reduce((a,b)=>a+b, 0) / longPeriod;
    
    const diff = ((shortAvg - longAvg) / longAvg) * 100;
    
    // Randomize Confidence around the actual divergence
    let baseConfidence = Math.min(Math.abs(diff) * 200, 95); // Exaggerate diff for demo
    baseConfidence += (Math.random() * 20 - 10); // +/- 10%
    baseConfidence = Math.floor(Math.max(0, Math.min(100, baseConfidence)));

    if (diff > 0.15) {
        setAISignal('BUY', baseConfidence);
    } else if (diff < -0.15) {
        setAISignal('SELL', baseConfidence);
    } else {
        setAISignal('HOLD', 0);
    }
}

function setAISignal(type, confidence) {
    aiActiveSignal.type = type;
    aiActiveSignal.confidence = confidence;
    
    // Generate a mock hash ID
    aiActiveSignal.id = "0x" + Math.random().toString(16).substring(2, 10).toUpperCase();

    aiSignalEl.innerText = type;
    aiSignalEl.className = '';
    
    if (type === 'BUY') aiSignalEl.classList.add('signal-buy');
    else if (type === 'SELL') aiSignalEl.classList.add('signal-sell');
    else aiSignalEl.classList.add('signal-neutral');
    
    if(type === 'HOLD') {
        aiConfidenceEl.innerText = '--%';
        aiIdEl.innerText = '--';
        btnApproveAI.disabled = true;
    } else {
        aiConfidenceEl.innerText = `${confidence}%`;
        aiIdEl.innerText = aiActiveSignal.id;
        // Only enable if wallet is connected
        if(contract) btnApproveAI.disabled = false;
        
        // Visual indicator of contract failure potential
        aiConfidenceEl.style.color = confidence >= 70 ? 'var(--buy-color)' : 'var(--sell-color)';
    }
}

// --- UTILS ---
function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerText = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}
