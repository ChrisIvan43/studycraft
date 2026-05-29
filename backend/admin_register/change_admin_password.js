const form2 = document.getElementById("change-password-form");

form2.addEventListener("submit", e=>{
    e.preventDefault();
    const pwd = form2.new_password.value;
    const confirmPwd = form2.confirm_password.value;
    if(pwd!==confirmPwd){ alert("Passwords do not match!"); return; }

    const formData = new FormData(form2);
    fetch("change_admin_password.php", {method:"POST", body:formData})
    .then(res=>res.text()).then(data=>{
        alert(data);
        if(data.includes("success")){
            form2.reset();
        }
    }).catch(()=>alert("Server error!"));
});