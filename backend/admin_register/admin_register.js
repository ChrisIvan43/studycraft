const form = document.getElementById("admin-register-form");
const passwordInput = document.getElementById("password");
const strengthDisplay = document.getElementById("password-strength");

function checkStrength(pwd){
    let strength = "Weak";
    const regexes = [/.{8,}/, /[A-Z]/, /[0-9]/, /[!@#$%^&*]/];
    const passed = regexes.reduce((acc, r) => acc + r.test(pwd), 0);
    if(passed>=3) strength="Medium";
    if(passed===4) strength="Strong";
    return strength;
}

passwordInput.addEventListener("input", ()=>{
    const strength = checkStrength(passwordInput.value);
    strengthDisplay.textContent = "Strength: "+strength;
    if(strength==="Weak") strengthDisplay.style.color="red";
    else if(strength==="Medium") strengthDisplay.style.color="orange";
    else strengthDisplay.style.color="green";
});

form.addEventListener("submit", e=>{
    e.preventDefault();
    const pwd = passwordInput.value;
    const confirmPwd = document.getElementById("confirm-password").value;
    if(pwd!==confirmPwd){
        alert("Passwords do not match!");
        return;
    }

    const formData = new FormData(form);
    fetch("admin_register.php", {
        method:"POST",
        body: formData
    }).then(res=>res.text()).then(data=>{
        alert(data);
        if(data.includes("success")){
            form.reset();
        }
    }).catch(()=>alert("Server error!"));
});