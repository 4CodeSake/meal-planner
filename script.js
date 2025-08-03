// Form logic (only runs on index.html)
if (document.getElementById('mealForm')) {
    const otherCheck = document.getElementById('otherCheck');
    const otherField = document.getElementById('otherField');
    const otherInput = document.getElementById('otherExclusions');
    const disclaimerSection = document.getElementById('disclaimerSection');
    const disclaimerCheck = document.getElementById('disclaimerCheck');
  
    otherCheck.addEventListener('change', () => {
      otherField.style.display = otherCheck.checked ? 'block' : 'none';
      if (!otherCheck.checked) otherInput.value = "";
      checkAllergySelection();
    });
  
    document.querySelectorAll('input[name="exclusions"]').forEach(el => {
      el.addEventListener('change', checkAllergySelection);
    });
  
    function checkAllergySelection() {
      const anyChecked = [...document.querySelectorAll('input[name="exclusions"]:checked')].length > 0 || otherCheck.checked;
      disclaimerSection.style.display = anyChecked ? 'block' : 'none';
      if (!anyChecked) disclaimerCheck.checked = false;
    }
  
    document.getElementById('mealForm').addEventListener('submit', function (e) {
      e.preventDefault();
  
      if (otherCheck.checked && otherInput.value.trim() === "") {
        alert("⚠️ Please enter your additional allergy or exclusion in the text box.");
        otherInput.focus();
        return;
      }
  
      const anyAllergy = [...document.querySelectorAll('input[name="exclusions"]:checked')].length > 0 || otherCheck.checked;
      if (anyAllergy && !disclaimerCheck.checked) {
        alert("⚠️ Please confirm you acknowledge responsibility for checking ingredients.");
        disclaimerCheck.focus();
        return;
      }
  
      const formData = new FormData(this);
      const data = Object.fromEntries(formData.entries());
  
      const exclusions = [...document.querySelectorAll('input[name="exclusions"]:checked')].map(el => el.value);
      if (otherInput.value.trim()) exclusions.push(otherInput.value.trim());
  
      data.exclusions = exclusions;
  
      localStorage.setItem("zefferlyUserData", JSON.stringify(data));
      window.location.href = "results.html";
    });
  }
  
  // ==========================
  // Results Page Logic
  // ==========================
  if (window.location.pathname.includes("results.html")) {
    const userData = JSON.parse(localStorage.getItem("zefferlyUserData") || "{}");
    const recipeContainer = document.getElementById("recipeResults");
  
    const csvUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vS2zbUqHf09eK1c8Ez9AlLV16JoSCTbsDl7utmbjFOK9JW_g42l4fYfLm4FX4mwvI8M2Hn69vUfs5Yw/pub?output=csv";
  
    Papa.parse(csvUrl, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: function(results) {
        const allRecipes = results.data;
  
        const filteredRecipes = allRecipes.filter(recipe => {
          const diet = (recipe.diet || "").toLowerCase();
          const exclusions = (recipe.exclusions || "").toLowerCase();
          const matchesDiet = userData.diet ? diet.includes(userData.diet.toLowerCase()) : true;
          const avoidsAllergens = (userData.exclusions || []).every(ex => !exclusions.includes(ex.toLowerCase()));
          return matchesDiet && avoidsAllergens;
        });
  
        if (filteredRecipes.length === 0) {
          recipeContainer.innerHTML = `<p>No recipes match your preferences.</p>`;
          return;
        }
  
        filteredRecipes.forEach((recipe, index) => {
            const card = document.createElement("div");
            card.className = "recipe-card";
          
            // Cleanly split ingredients by comma or newline
            const ingredientsHtml = (recipe.ingredients || "")
              .split(/\n|,/)
              .map(item => `<div>${item.trim()}</div>`)
              .join("");
          
            // Cleanly split steps by newline only — assuming steps are already numbered in the sheet
            const stepsHtml = (recipe.steps || "")
              .split(/\n/)
              .filter(step => step.trim() !== "")
              .map(step => `<div>${step.trim()}</div>`)
              .join("");
          
            // Image debug helper — optional console log
            console.log("Image URL:", recipe.imageurl);
          
            card.innerHTML = `
              <h2>Day ${index + 1}: ${recipe.title || "Untitled Recipe"}</h2>
              ${recipe.imageurl && recipe.imageurl.startsWith("http") ? `<img src="${recipe.imageurl}" alt="${recipe.title}" style="max-width:100%; border-radius:8px; margin:10px 0;" />` : "<div style='color:#888;'>No image available</div>"}
              <p><strong>Ingredients:</strong><br>${ingredientsHtml}</p>
              <p><strong>Instructions:</strong><br>${stepsHtml}</p>
            `;
          
            recipeContainer.appendChild(card);
          });
      },
      error: function(error) {
        console.error("Error parsing CSV:", error);
        recipeContainer.innerHTML = "<p>Failed to load recipe data.</p>";
      }
    });
  }