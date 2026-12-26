function validateForm() {
   // console.log(document.getElementById("FIRSTName").value);
   // console.log(document.getElementById("LASTName").value);
   // console.log(document.getElementById("emailId").value);
   // console.log(document.getElementById("password").value);
   // return false; 
   // alert("Form submitted successfully!");
   
   const userData = {
     FIRSTName: document.getElementById("FIRSTName").value,
     LASTName: document.getElementById("LASTName").value,
     emailId: document.getElementById("emailId").value,
     password: document.getElementById("password").value,
   };
   // just calling the API to check if the data is being sent correctly
   console.log(userData);
   const response = fetch("http://localhost:3000/register",{
      method: "post",
      headers: {
         "Content-Type": "application/json"
      },
      body: JSON.stringify(userData)
   })
   const result = response.json();
   console.log(result);
   return false; // Prevent form submission for demonstration purposes
}
