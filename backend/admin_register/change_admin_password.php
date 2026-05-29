<?php
session_start();
include "../php/db.php"; // adjust path

$email = $_POST['email'];
$cellphone = $_POST['cellphone'];
$new_password = $_POST['new_password'];
$confirm_password = $_POST['confirm_password'];

if($new_password!==$confirm_password){
    die("Passwords do not match");
}

$stmt = $conn->prepare("SELECT * FROM users WHERE email=? AND cellphone=? AND role='admin'");
$stmt->bind_param("ss",$email,$cellphone);
$stmt->execute();
$res = $stmt->get_result();

if($res->num_rows===0){
    die("Admin not found or wrong cellphone");
}

$hashed = password_hash($new_password,PASSWORD_DEFAULT);
$update = $conn->prepare("UPDATE users SET password=? WHERE email=? AND role='admin'");
$update->bind_param("ss",$hashed,$email);
if($update->execute()){
    echo "Password change success!";
}else{
    echo "Database error: ".$update->error;
}