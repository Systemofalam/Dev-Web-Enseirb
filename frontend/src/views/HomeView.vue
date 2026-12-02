<template>
  <!-- ---- Accroche ---- -->
  <section class="hero">
    <h1>SeenFlix</h1>
    <p>Recherche des films et séries, et garde tes favoris.</p>
    <div class="cta">
      <!-- des liens (on change de page) qui ont l'apparence de boutons -->
      <RouterLink to="/search" class="cta-primary">Rechercher</RouterLink>
      <RouterLink to="/auth" class="cta-secondary">Connexion</RouterLink>
    </div>
  </section>

  <!-- ---- Ce qu'on peut faire, en 3 étapes ---- -->
  <ol class="steps">
    <li>
      <span class="step-number">1</span>
      <h2>Cherche</h2>
      <span class="step-text">Films et séries, avec leur affiche et leur note.</span>
    </li>
    <li>
      <span class="step-number">2</span>
      <h2>Garde</h2>
      <span class="step-text">Ajoute tes coups de cœur à tes favoris.</span>
    </li>
    <li>
      <span class="step-number">3</span>
      <h2>Note</h2>
      <span class="step-text">Donne ta note sur 5 et un court commentaire.</span>
    </li>
  </ol>
</template>

<style scoped>
/* ---- Accroche ---- */
.hero {
  padding: 4rem 0 3rem;
  text-align: center;
}

.hero h1 {
  font-size: clamp(4rem, 12vw, 8rem); /* grand titre qui s'adapte à la largeur de l'écran */
  color: var(--accent-text);
  margin-bottom: 0.25em;
}

.hero p {
  font-size: 1.25rem;
  color: var(--text-muted);
  margin: 0 0 2rem;
}

.cta {
  display: flex;
  justify-content: center;
  gap: 1rem;
}

/* Liens habillés comme les boutons globaux (main.css) */
.cta-primary,
.cta-secondary {
  padding: 0.6em 1.6em;
  border: 1px solid var(--accent);
  font-weight: 600;
  transition: background-color 0.2s, border-color 0.2s;
}

.cta-primary {
  background: var(--accent);
  color: #fff;
}

.cta-primary:hover {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
  text-decoration: none;
}

.cta-secondary {
  background: #fff;              /* même style que le bouton "Retirer" */
  border-color: #fff;
  color: #000;
}

.cta-secondary:hover {
  background: #ddd;
  border-color: #ddd;
  text-decoration: none;
}

/* ---- 3 étapes ---- */
.steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); /* 3 colonnes, empilées sur mobile */
  gap: 1.5rem;
}

.steps li {
  padding: 1.5rem;
  background: var(--surface);
}

.step-number {
  font-family: var(--font-title);
  font-size: 3rem;
  line-height: 1;
  color: var(--accent);
}

.steps h2 {
  margin: 0.25em 0;
}

.step-text {
  color: var(--text-muted);
}
</style>
