// Sloppy mode allows an initializer here, and the loop still writes the variable: reported.
for (var key = "a" in window.names) document.body.innerHTML = key;
