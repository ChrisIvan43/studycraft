<?php
session_start();
include "../php/db.php"; // adjust path to your db.php

// Secret key check
$SECRET_KEY = "MySuperSecretKey123";
if(!isset($_POST['secret_key']) || $_POST['secret_key']!==$SECRET_KEY){
    die("Unauthorized access");
}

// Collect inputs
$name = $_POST['fullname'];
$email = $_POST['email'];
$phone = $_POST['cellphone'];
$password = $_POST['password'];
$confirm_password = $_POST['confirm_password'];

// Password match check
if($password !== $confirm_password){
    die("Passwords do not match");
}

// Check if admin already exists
$stmt = $conn->prepare("SELECT * FROM users WHERE role='admin'");
$stmt->execute();
$res = $stmt->get_result();
if($res->num_rows>0){
    die("Admin account already exists!");
}

// Hash password
$hashed = password_hash($password, PASSWORD_DEFAULT);

// OTP simulation (for now, we just store it as verified)
$is_verified = 1;

// Insert admin
$stmt = $conn->prepare("INSERT INTO users (name,email,phone,password,role,is_active) VALUES (?,?,?,?,?,?)");
$role = 'admin';
$stmt->bind_param("sssssi",$name,$email,$phone,$hashed,$role,$is_verified);

if($stmt->execute()){
    echo "Admin registration success!";
}else{
    echo "Database error: ".$stmt->error;
}