<?php

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require __DIR__ . '/../src/Exception.php';
require __DIR__ . '/../src/PHPMailer.php';
require __DIR__ . '/../src/SMTP.php';

function sendOTP($email, $otp) {

    $mail = new PHPMailer(true);

    try {
        $mail->isSMTP();
        $mail->SMTPDebug = 2; // change to 2 if debugging
        $mail->Host       = 'smtp.gmail.com';
        $mail->SMTPAuth   = true;

        $mail->Username   = 'ivanmanlunas43@gmail.com';
        $mail->Password   = 'ucyfmtuoncapsmjr';

        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = 587;

        $mail->setFrom('ivanmanlunas43@gmail.com', 'StudyCraft');
        $mail->addReplyTo('ivanmanlunas43@gmail.com', 'StudyCraft Support');
        $mail->addAddress($email);

        $mail->isHTML(true);
        $mail->Subject = 'StudyCraft OTP Verification';
        $mail->Body = "
            <h2>StudyCraft Verification</h2>
            <p>Your OTP code is:</p>
            <h1>$otp</h1>
        ";

        $mail->send();
        return true;

    } catch (Exception $e) {
        echo "Mailer Error: " . $mail->ErrorInfo;
        return false;
    }
}