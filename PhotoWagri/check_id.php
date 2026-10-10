<?php

include './dbconn.php';

header('Content-Type: application/json; charset=UTF-8');

$userid = $_GET['id'];

$query="
SELECT
(
    SELECT COUNT(*)
    FROM info
    WHERE id='$userid'
) AS cnt
";

$result=mysqli_query($connect,$query);
$row=mysqli_fetch_array($result);

if($row['cnt'] > 0)
{
    echo json_encode(["available" => false]);
}
else
{
    echo json_encode(["available" => true]);
}
?>