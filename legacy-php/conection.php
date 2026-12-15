<?php
$servername= "localhost";
$username="root";
$password="";
$dbname="farm_to_home";

//create connection
$conn= mysqli_connect($servername,$username,$password,$dbname);

//check connection
if(!$conn){
    die("Connection Failed: " .mysqli_connect_error());
}
echo "Connected Successfully ";
$sql="INSERT INTO `registered` (full_name, email, pass_word, nationality, phone_no, gender) VALUES('$full_name', '$email', '$pass_word', '$nationality', '$phoneno', '$gender')";
if($conn ->query($sql) == TRUE){
    echo "Details Recorded Successfully";
}else{
    echo "Error: " .$sql."<br>".$conn->error;
}
$conn ->close();
?>


