// Règles de formulaire partagées (les mêmes contrôles sont refaits par Laravel).
export const EMAIL_RULE = {
  required: 'Email requis',
  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Adresse email invalide' },
  maxLength: { value: 255, message: 'Email trop long' },
}

export const PASSWORD_RULE = {
  required: 'Mot de passe requis',
  minLength: { value: 8, message: '8 caractères minimum' },
  maxLength: { value: 100, message: '100 caractères maximum' },
  validate: {
    letter: (v) => /[a-zA-Z]/.test(v) || 'Au moins une lettre',
    digit: (v) => /\d/.test(v) || 'Au moins un chiffre',
  },
}

// Numéro tunisien : 8 chiffres, avec ou sans +216 / 00216
export const phoneOk = (v) => /^(?:\+216|00216)?[2-9]\d{7}$/.test(v.replace(/\s/g, ''))

// Message affiché sur la connexion / l'inscription quand on vient du tunnel d'achat
export const checkoutNotice = (from) =>
  from && /^\/(checkout|order)/.test(from) // pages du tunnel d'achat ("pay" retiré car la page de paiement par carte n'existe plus)
    ? 'Un compte est nécessaire pour commander. Ton panier est gardé : tu reprendras ta commande juste après.'
    : null
