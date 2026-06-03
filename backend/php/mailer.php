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
        $mailHost = getenv('MAIL_HOST') ?: 'smtp.gmail.com';
        $mailPort = getenv('MAIL_PORT') ?: 587;
        $mailUser = getenv('MAIL_USER') ?: null;
        $mailPass = getenv('MAIL_PASS') ?: null;
        $mailFrom = getenv('MAIL_FROM') ?: $mailUser;
        $mailFromName = getenv('MAIL_FROM_NAME') ?: 'StudyCraft';

        if (empty($mailUser) || empty($mailPass)) {
            error_log('Mailer not configured: MAIL_USER or MAIL_PASS missing');
            return false;
        }

        $mail->Host       = $mailHost;
        $mail->SMTPAuth   = true;
        $mail->Username   = $mailUser;
        $mail->Password   = $mailPass;
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = $mailPort;

        $mail->setFrom($mailFrom, $mailFromName);
        $mail->addReplyTo($mailFrom, $mailFromName . ' Support');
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