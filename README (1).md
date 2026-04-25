# Smart Trading DApp (Web3 + AI Integration)

This project simulates a Decentralized Exchange (DEX) that accepts algorithmic trading signals. It bridges the gap between off-chain AI analysis and on-chain trade execution securely.

## Features
- **TradingPlatform.sol**: A Solidity smart contract handling mock deposits and trade executions. Crucially, it verifies the "AI Confidence Score" before allowing AI trades to process.
- **Exchange Dashboard**: A dark-mode, Binance-styled UI using `Chart.js` for plotting a random walk asset price.
- **AI Signal Oracle Simulation**: The frontend `app.js` utilizes a Moving Average intersection algorithm to generate Buy/Sell signals, confidence scores, and mock signal IDs, tying them automatically to the Blockchain via `ethers.js`.

---

## 🛠 Deployment & Setup Instructions

Follow these exact steps to compile and link your assignment for presentation.

### 1. Compile & Deploy the Smart Contract
1. Go to [Remix IDE (remix.ethereum.org)](https://remix.ethereum.org/).
2. Create a new document in the Remix `contracts` folder named `TradingPlatform.sol`.
3. Copy the code from `smart-trading-dapp/contracts/TradingPlatform.sol` and paste it there.
4. Click the **Solidity Compiler** tab. Make sure the compiler version matches `^0.8.0` and click **Compile**.
5. Switch to the **Deploy & Run Transactions** tab.
    - Select **Remix VM (Cancun)**.
    - Click **Deploy**.
6. **Save the Address:** Under the *Deployed Contracts* section, find your new contract and click the "Copy" icon next to the hash address.

### 2. Connect the DApp
1. Open the file `smart-trading-dapp/frontend/app.js` in your code editor.
2. At the top of `app.js`, look for:
   `const CONTRACT_ADDRESS = "0xYourDeployedContractAddressHere";`
3. Replace the placeholder string with the address you just copied from Remix. Save the file.

### 3. Run and Present
1. Open up `index.html` via a local web server (using the VS Code "Live Server" extension is perfect).
2. Ensure you have the **MetaMask** browser extension installed and connected to the same network (e.g. Localhost or Sepolia).
3. **Execution Steps:**
   - Click **Connect Wallet**.
   - Click **Deposit Capital** (this simulates an exchange deposit, routing 1 ETH through your new Smart Contract).
   - Wait for the AI Insight Panel to flash a Buy/Sell signal.
   - If the Confidence Score is **over 70%**, you can hit **Approve AI Trade**. MetaMask will pop up to sign the transaction. 
   - *Note: If somehow you trigger it under 70%, the Smart Contract `require` statement will revert the transaction!* This is an excellent point to highlight during your presentation.
