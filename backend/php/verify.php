<?php
include "db.php";

function getTableColumn($conn, $table, $candidates) {
    $result = $conn->query("SHOW COLUMNS FROM `$table`");
    if (!$result) {
        return null;
    }

    while ($row = $result->fetch_assoc()) {
        if (in_array($row['Field'], $candidates, true)) {
            return $row['Field'];
        }
    }

    return null;
}

$email = $_POST['email'];
$otp = $_POST['otp'];

$emailCol = getTableColumn($conn, 'users', ['email', 'gmail']);
$otpCol = getTableColumn($conn, 'users', ['otp_code']);
$verifiedCol = getTableColumn($conn, 'users', ['is_verified', 'verified']);

if (!$emailCol || !$otpCol) {
    echo "Server schema mismatch. Please check the users table columns.";
    exit;
}

$stmt = $conn->prepare("SELECT `$otpCol` FROM users WHERE `$emailCol`=?");
if (!$stmt) {
    echo "Database error: " . $conn->error;
    exit;
}

$stmt->bind_param("s", $email);
$stmt->execute();
$res = $stmt->get_result();

if ($row = $res->fetch_assoc()) {
    if ($row[$otpCol] == $otp) {
        $updateFields = [];
        if ($verifiedCol) {
            $updateFields[] = "`$verifiedCol`=1";
        }
        $updateFields[] = "`$otpCol`=NULL";

        $updateSql = "UPDATE users SET " . implode(', ', $updateFields) . " WHERE `$emailCol`=?";
        $update = $conn->prepare($updateSql);
        if (!$update) {
            echo "Database error: " . $conn->error;
            exit;
        }
        $update->bind_param("s", $email);
        $update->execute();
        echo "verified";
    } else {
        echo "Invalid OTP";
    }
} else {
    echo "User not found";
}
?>