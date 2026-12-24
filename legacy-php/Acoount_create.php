<?php
include __DIR__ . '/connections.php';

session_start();

$full_name = $email = $pass_word = $nationality = $phoneno = $gender = '';
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $full_name = trim($_POST['full_name'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $pass_word = $_POST['pass_word'] ?? '';
    $nationality = trim($_POST['nationality'] ?? '');
    $phoneno = trim($_POST['phoneno'] ?? '');
    $gender = trim($_POST['gender'] ?? '');

    if (!preg_match('/^[a-zA-Z ]{2,}$/', $full_name)) {
        $error = 'Please enter a valid full name.';
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $error = 'Please enter a valid email address.';
    } elseif (strlen($pass_word) < 8) {
        $error = 'Password must be at least 8 characters.';
    } elseif ($nationality === '' || $phoneno === '' || $gender === '') {
        $error = 'Please complete all required fields.';
    } else {
        $check = $conn->prepare('SELECT 1 FROM registered WHERE email = ? LIMIT 1');
        $check->bind_param('s', $email);
        $check->execute();
        $check->store_result();

        if ($check->num_rows > 0) {
            $error = 'An account with this email already exists.';
        } else {
            $password_hash = password_hash($pass_word, PASSWORD_DEFAULT);
            $insert = $conn->prepare('INSERT INTO registered (full_name, email, pass_word, nationality, phoneno, gender) VALUES (?, ?, ?, ?, ?, ?)');
            $insert->bind_param('ssssss', $full_name, $email, $password_hash, $nationality, $phoneno, $gender);

            if ($insert->execute()) {
                session_regenerate_id(true);
                $_SESSION['user_email'] = $email;
                $_SESSION['user_name'] = $full_name;
                header('Location: stocks.php');
                exit;
            }

            error_log('Account registration failed: ' . $insert->error);
            $error = 'We could not create your account. Please try again.';
        }

        $check->close();
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Create Account — Farm to Home</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
    <link rel="stylesheet" href="modern-ui.css">
</head>
<body class="auth-page">
<main class="auth-shell auth-shell-register">
    <section class="auth-panel auth-story">
        <a class="brand auth-brand" href="Front_page.php"><span class="brand-mark"><i class="fa-solid fa-leaf"></i></span><span><strong>Farm</strong> to Home</span></a>
        <div><span class="eyebrow"><i class="fa-solid fa-user-plus"></i> Join the marketplace</span><h1>Fresh choices.<br>Simple delivery.</h1><p>Create your account and discover quality produce sourced close to home.</p></div>
        <div class="auth-benefits"><span><i class="fa-solid fa-leaf"></i> Local farmers</span><span><i class="fa-solid fa-shield-heart"></i> Safe account</span></div>
    </section>
    <section class="auth-panel auth-form-panel">
        <a class="back-link" href="Front_page.php"><i class="fa-solid fa-arrow-left"></i> Back to home</a>
        <form class="auth-form register-form" action="Acoount_create.php" method="post" novalidate>
            <header><span class="eyebrow">New account</span><h2>Create account</h2><p>It only takes a minute.</p></header>
            <?php if ($error): ?><div class="form-alert" role="alert"><i class="fa-solid fa-circle-exclamation"></i><?= htmlspecialchars($error) ?></div><?php endif; ?>
            <div class="form-grid">
                <div class="form-field"><label for="full_name">Full name</label><div class="form-input"><i class="fa-regular fa-user"></i><input id="full_name" name="full_name" value="<?= htmlspecialchars($full_name) ?>" required></div></div>
                <div class="form-field"><label for="email">Email address</label><div class="form-input"><i class="fa-regular fa-envelope"></i><input id="email" name="email" type="email" value="<?= htmlspecialchars($email) ?>" required></div></div>
                <div class="form-field"><label for="password">Password</label><div class="form-input"><i class="fa-solid fa-lock"></i><input id="password" name="pass_word" type="password" minlength="8" autocomplete="new-password" required><button type="button" class="password-toggle"><i class="fa-regular fa-eye"></i></button></div></div>
                <div class="form-field"><label for="nationality">Nationality</label><div class="form-input"><i class="fa-solid fa-earth-africa"></i><select id="nationality" name="nationality" required><option value="">Select country</option><?php foreach (["NIGERIA","GHANA","SOUTH-AFRICA","AMERICA","CANADA","INDIA","DUBAI","EGYPT","CHINA","JAPAN","CAMEROON","SENEGAL","MOROCCO","OTHER"] as $country): ?><option <?= $nationality === $country ? 'selected' : '' ?>><?= $country ?></option><?php endforeach; ?></select></div></div>
                <div class="form-field"><label for="phoneno">Phone number</label><div class="form-input"><i class="fa-solid fa-phone"></i><input id="phoneno" name="phoneno" type="tel" value="<?= htmlspecialchars($phoneno) ?>" required></div></div>
                <fieldset class="form-field gender-field"><legend>Gender</legend><div class="gender-options"><label><input type="radio" name="gender" value="Male" <?= $gender === 'Male' ? 'checked' : '' ?> required> Male</label><label><input type="radio" name="gender" value="Female" <?= $gender === 'Female' ? 'checked' : '' ?>> Female</label><label><input type="radio" name="gender" value="Others" <?= $gender === 'Others' ? 'checked' : '' ?>> Other</label></div></fieldset>
            </div>
            <label class="consent"><input type="checkbox" required> I agree to the account terms and privacy policy.</label>
            <button class="auth-submit" type="submit">Create account <i class="fa-solid fa-arrow-right"></i></button>
            <p class="auth-switch">Already have an account? <a href="Account_create_log.php">Log in</a></p>
        </form>
    </section>
</main>
<script>
const toggle=document.querySelector('.password-toggle'),password=document.querySelector('#password');
toggle.addEventListener('click',()=>{const show=password.type==='password';password.type=show?'text':'password';toggle.innerHTML=show?'<i class="fa-regular fa-eye-slash"></i>':'<i class="fa-regular fa-eye"></i>';});
</script>
</body>
</html>
