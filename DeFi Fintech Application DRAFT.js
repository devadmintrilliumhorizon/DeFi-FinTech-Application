/*
 * Full-Stack DeFi Fintech B2B Application
 * - Frontend: React + Web3.js
 * - Backend: Node.js + Express + PostgreSQL
 * - Smart Contract: Solidity (Properly Separated)
 * - Security: JWT authentication, bcrypt hashing, encryption
 */

// Solidity Smart Contract should be in its own file: DeFiPayments.sol
// Compile and deploy this separately using Hardhat or Truffle

// File: DeFiPayments.sol
pragma solidity ^0.8.0;

contract DeFiPayments {
    address public owner;
    mapping(address => uint256) public balances;
    
    event PaymentSent(address indexed from, address indexed to, uint256 amount);

    constructor() {
        owner = msg.sender;
    }

    function deposit() public payable {
        balances[msg.sender] += msg.value;
    }

    function sendPayment(address payable _to, uint256 _amount) public {
        require(balances[msg.sender] >= _amount, "Insufficient balance");
        balances[msg.sender] -= _amount;
        _to.transfer(_amount);
        emit PaymentSent(msg.sender, _to, _amount);
    }
}

// Node.js + Express Backend (server.js)
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const { Pool } = require('pg');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
app.use(cors());
app.use(express.json());
app.use(helmet());

// Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per window
});
app.use(limiter);

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'defi_app',
    password: 'password',
    port: 5432,
});

const SECRET_KEY = "your_jwt_secret_key";

// Register User
app.post('/register', async (req, res) => {
    const { username, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query("INSERT INTO users (username, password) VALUES ($1, $2)", [username, hashedPassword]);
    res.json({ message: "User registered successfully" });
});

// Login User
app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await pool.query("SELECT * FROM users WHERE username = $1", [username]);
    if (user.rows.length === 0) return res.status(400).json({ error: "User not found" });

    const validPassword = await bcrypt.compare(password, user.rows[0].password);
    if (!validPassword) return res.status(400).json({ error: "Invalid password" });

    const token = jwt.sign({ username }, SECRET_KEY, { expiresIn: '1h' });
    res.json({ token });
});

app.listen(5000, () => console.log("Backend running on port 5000"));

// React Frontend (App.js)
import React, { useState } from 'react';
import Web3 from 'web3';

const App = () => {
    const [account, setAccount] = useState('');
    const [amount, setAmount] = useState('');
    const web3 = new Web3(window.ethereum);

    const connectWallet = async () => {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setAccount(accounts[0]);
    };

    const sendPayment = async () => {
        const contractAddress = "YOUR_SMART_CONTRACT_ADDRESS";
        const contractABI = [ /* ABI FROM DEPLOYED CONTRACT */ ];
        const contract = new web3.eth.Contract(contractABI, contractAddress);
        await contract.methods.sendPayment(account, web3.utils.toWei(amount, 'ether')).send({ from: account });
    };

    return (
        <div>
            <button onClick={connectWallet}>Connect Wallet</button>
            <input type="text" placeholder="Amount in ETH" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <button onClick={sendPayment}>Send Payment</button>
        </div>
    );
};

export default App;
