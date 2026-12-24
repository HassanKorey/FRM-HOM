<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>REGISTER</title>
    <link rel="Stylesheet" href="..\FRM-HOM\Account_create.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.2/css/all.min.css">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" integrity="sha384-QWTKZyjpPEjISv5WaRU9OFeRpok6YctnYmDr5pNlyT2bRjXh0JMhjY6hW+ALEwIH" crossorigin="anonymous">
    <script src="https://kit.fontawesome.com/c5355fa9b1.js" crossorigin="anonymous"></script> 
    <script type="text/javascript" src="https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js"></script> 
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js" integrity="sha384-YvpcrYf0tY3lHB60NNkmXc5s9fDVZLESaAA55NDzOxhy9GkcIdslK1eN7N6jIeHz" crossorigin="anonymous"></script>
</head>
<body>

<?php
$full_name_Err = $email_Err = $pass_word_Err = $nationality_Err = $phoneno_Err = $gender_Err = "";
$full_name = $email = $pass_word = $nationality = $phoneno = $gender="";
if ($_SERVER["REQUEST_METHOD"] == "POST"){
    if (empty($_POST["full_name"])){
        $full_name_Err= "Full Name is required";
    }else{
        $full_name= test_input($_POST["full_name"]);
    }
    if (!preg_match("/^[a-zA-Z ]*$/",$full_name)) {
        $full_name_Err = "Only letters and white space allowed";
      }
      if (empty($_POST["email"])){
        $e_mailErr="Email is required";
    }else{
        $email= test_input($_POST["email"]);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $e_mailErr = "Invalid email format";
      }
    if (empty($_POST["pass_word"])){    
        $password_Err="Password is required";
    }else{
        $pass_word= test_input($_POST["pass_word"]);
    }

    if(empty($_POST["nationality"])){
        $nationality_Err="Country is required";
    }else{
        $nationality= test_input($_POST["nationality"]);
    }
  
    if (empty($_POST["phoneno"])){
        $phoneno_Err="Phone is required";
    }else
        $phoneno= test_input($_POST["phoneno"]);
    }
    
    if(empty($_POST["gender"])){
        $genderErr="Gender is required";
    }else{
    $gender= test_input($_POST["gender"]);
    }

function test_input($data){
    $data = trim($data);
    $data = stripslashes($data);
    $data = htmlspecialchars($data);
    return $data;
}

?>

    <center> 
        <div class="hea">
        <h1 class="py-4">FARM TO HOME</h1>
        <p style="text-transform:uppercase;">Order Your Goods Let us get it delivered to you, safe and at a minimal price</p>
        <ul>
            <li><a href="..\FRM-HOM\Front_page.php">HOME</a></li>
            <li><a  href="#foot">ABOUT</a></li>
            <li><a href="#dev">DEVELOPERS</a></li>
        </ul>
        </div>
        
        </center>

<form class="container" action="..\FRM-HOM\Acoount_create.php" method="post" action="<?php echo htmlspecialchars($_SERVER["PHP_SELF"]);?>">
        <h3 class="text-white">REGISTER</h3>
        <hr>
        <label>Full Name:</label><span class="error">*<?php echo $full_name_Err ?> </span><br>
        <input class="user" name="full_name" type="text" placeholder="Enter Your Full Name" value="<?php echo $full_name; ?>"><br>
        <br>
        <label>Email address:</label><span class="error">*<?php echo $email_Err ?> </span><br>
        <input class="user" name="email" type="email"  placeholder="Enter Your Email Address" <?php echo $email; ?>><br>
        <br>
        <label>Password:</label><span class="error">*<?php echo $pass_word_Err ?> </span><br>
        <input class="user" name="pass_word" type="password"  placeholder="Enter Your Password" maxlength="10" <?php echo $pass_word; ?>><br>
        <br>
        <label>Nationality:</label><span class="error">*<?php echo $nationality_Err ?> </span><br>
        <select id="COUNTRY" name="nationality" class="user" <?php echo $nationality; ?>>
            <option></option>
            <option>NIGERIA</option>
            <option>GHANA</option>
            <option>AMERICA</option>
            <option>SOUTH-KOREA</option>
            <option>LONDON</option>
            <option>SOUTH-AFRICA</option>
            <option>INDIA</option>
            <option>CAMEROON</option>
            <option>PAKISTIAN</option>
            <option>DUBAI</option>
            <option>NORTH-KOREA</option>
            <option>CHINA</option>
            <option>RUSSIA</option>
            <option>JAPAN</option>
            <option>EGYPT</option>
            <option>IRAN</option>
            <option>ITALY</option>
            <option>POLAND</option>
            <option>CANADA</option>
            <option>MOROCCO</option>
            <opton>NEPAL</opton>
            <option>MALI</option>
            <option>SYRIA</option>
            <option>CHAD</option>
            <option>SOMALIA</option>
            <option>SENEGAL</option>
            <option>ZIMBABWAE</option>
            <option>BELGIUM</option>
            <option>SOUTH-SOUDAN</option>
            <option>SWEDEN</option>
            <option>GREECE</option>
        </select>
        <br>
        <label>Phone Number:</label><span class="error">*<?php echo $phoneno_Err ?> </span><br>
        <input class="user" name="phoneno" type="tel" placeholder="Phone Number" maxlength="15" <?php echo $phoneno; ?>><br>
        <label>Gender:</label>
        Male<input  name="gender" type="checkbox" value="Male" <?php if (isset($gender) && $gender == "Male") echo "Checked";?>>
        Female<input name="gender" type="checkbox" value="Female" <?php if (isset($gender) && $gender == "Female") echo "Checked";?>>
        Others<input name="gender" type="checkbox" value="Others" <?php if (isset($gender) && $gender == "Others") echo "Checked"; ?>><br>
        <span class="error">*<?php echo $gender_Err ?> </span>
        <br>
       <label>Remember Me</label> <input class="remem" type="checkbox"><br>
        <p class="text-white">Your personal data will be used to support your experince throughout this website, to manage access to your account and for other purposes described in our <a href="#privacy_Policy">privacy policy.</a></p>
        <input class="verify" type="submit" value="REGISTER">
        <p class="text-white">Oppss !!! Already have an account ? Click on <a class="myA" href="..\FRM-HOM\Account_create_log.php";>LogIn</a></p>
    </form>
<?php
        include "conection.php";
?>

<div class="container-fluid">
<div class="row">
<div id="about" class="section col-lg-4">
    <h3>CONTACT INFO:</h3>
    <p><Address>
        No 50, Kparumogi, Patigi, Kwara State-Nigeria
    </Address></p>
    <p>Mobile: +2349015621510</p>
    <p>Email: oniyeabdullahi00@gmail.com</p>
    <p>Website: https//farmtohome.com.ng</p>
</div>

<div id="about" class="section col-lg-4">
    <h3>INFORMATION</h3>
    <p>About us</p>
    <p>Delivery Information</p>
    <p>Privacy Policy</p>
    <p>Terms and Conditions</p>
    <p>Affliate Program</p>
    <p>Affliate LogIn</p>
    <p>Product Links</p>
</div>

<div id="about" class="section col-lg-4">
    <h3>FOLLOW US</h3>
    <p><a class="lin" href="https://www.facebook.com/oniye.akanbi?mibextid=ZbWKwL"><i class="fa-brands fa-facebook"></i> Facebook</a></p>
    <p><a class="lin" href="https://www.instagram.com/abdul_graphix?igsh=YzljYTk1ODg3Zg=="></i><i class="fa-brands fa-instagram"></i> Instagram</a></p>
    <p><a class="lin" href="https://www.tiktok.com/@oniye_abdullahi?_t=8m9OVzH2Z9i&_r=1"> <i class="fa-brands fa-tiktok"></i> Tiktok</a></p>
    <p><a class="lin" href="https://www.youtube.com/@oniyeabdullahi4040"><i class="fa-brands fa-youtube"></i> Youtube</a></p>
</div>
</div>
</div>

<footer class="footer">
    <p>&#169 Farm To Home; Powered By: Fruitful_code 2024</p>
</footer>

</body>
</html>