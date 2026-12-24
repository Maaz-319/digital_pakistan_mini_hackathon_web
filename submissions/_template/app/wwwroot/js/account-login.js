const toggle = document.getElementById("toggle-password");
toggle.addEventListener("click", () => {
    const input = document.getElementById("Password");
    input.type = input.type === "password" ? "text" : "password";
    toggle.textContent = input.type === "password" ? "Show password" : "Hide password";
});
