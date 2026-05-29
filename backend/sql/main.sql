-- Create Database
CREATE DATABASE `StudyCraft-Capstone`;

-- Use Database
USE `StudyCraft-Capstone`;



/* =========================================================
   ADMIN TABLE
   ========================================================= */

CREATE TABLE admin (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    
    gmail VARCHAR(100) NOT NULL UNIQUE,
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);



/* =========================================================
   USER TABLE
   ========================================================= */

CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    
    gmail VARCHAR(100) NOT NULL UNIQUE,
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);