/**
 * Listes de départ par métier : des noms courants, classés par catégorie, que
 * le commerçant coche et complète. Aucun prix n'est proposé : ils varient trop
 * d'un pays et d'un fournisseur à l'autre.
 */
type Entry = string | [name: string, unit: string];

export type StarterProduct = { key: string; name: string; unit: string; category: string };
export type StarterTrade = { code: string; label: string; groups: { category: string; products: StarterProduct[] }[] };

const TRADES: { code: string; label: string; categories: Record<string, Entry[]> }[] = [
  {
    code: "cosmetique",
    label: "Cosmétique",
    categories: {
      "Soins du corps": ["Lait corporel", "Crème hydratante", "Beurre de karité", "Savon noir", "Savon de toilette", "Gel douche", "Gommage corporel"],
      "Soins du visage": ["Crème visage", "Nettoyant visage", "Sérum visage", "Crème solaire"],
      Cheveux: ["Shampoing", "Après-shampoing", "Huile capillaire", "Gel coiffant", "Défrisant", ["Mèches", "paquet"], "Perruque"],
      Maquillage: ["Fond de teint", "Poudre compacte", "Rouge à lèvres", "Mascara", "Crayon à yeux", "Vernis à ongles"],
      "Parfums et hygiène": ["Parfum femme", "Parfum homme", "Déodorant"],
    },
  },
  {
    code: "vetements",
    label: "Vêtements",
    categories: {
      Homme: ["T-shirt homme", "Chemise homme", "Polo homme", "Pantalon homme", "Jean homme", "Boubou homme"],
      Femme: ["Robe", "Jupe", "Chemisier femme", "T-shirt femme", "Pantalon femme", "Jean femme", "Boubou femme"],
      Enfant: ["T-shirt enfant", "Robe enfant", "Pantalon enfant", ["Ensemble bébé", "ensemble"]],
      "Tissus et sous-vêtements": [["Pagne", "pièce"], "Culotte", "Caleçon", "Soutien-gorge", ["Chaussettes", "paire"]],
      "Chaussures et accessoires": [["Baskets", "paire"], ["Sandales", "paire"], ["Chaussures de ville", "paire"], "Ceinture", "Casquette", "Sac à main", "Foulard"],
    },
  },
  {
    code: "telephonie",
    label: "Téléphones",
    categories: {
      Téléphones: ["Smartphone", "Téléphone à touches", "Tablette"],
      "Charge et énergie": ["Chargeur USB-C", "Chargeur Micro-USB", "Chargeur iPhone", "Câble USB-C", "Câble iPhone", "Batterie externe", "Batterie de téléphone", "Chargeur voiture"],
      Protection: ["Coque de téléphone", "Verre trempé", "Étui à rabat"],
      Audio: ["Écouteurs filaires", "Écouteurs sans fil", "Casque Bluetooth", "Enceinte Bluetooth"],
      "Mémoire et accessoires": ["Carte mémoire 32 Go", "Carte mémoire 64 Go", "Clé USB 32 Go", "Support de téléphone", "Perche à selfie", "Montre connectée"],
    },
  },
  {
    code: "quincaillerie",
    label: "Quincaillerie",
    categories: {
      "Outils à main": ["Marteau", "Tournevis", "Pince universelle", "Clé à molette", "Scie à métaux", "Mètre ruban", "Niveau à bulle", "Truelle"],
      Fixation: [["Clous", "kg"], ["Vis à bois", "boîte"], ["Chevilles", "boîte"], ["Boulons et écrous", "boîte"], ["Fil de fer", "rouleau"]],
      Construction: [["Ciment 50 kg", "sac"], ["Fer à béton 8 mm", "barre"], ["Fer à béton 10 mm", "barre"], ["Tôle ondulée", "feuille"]],
      Plomberie: [["Tuyau PVC", "barre"], "Robinet", "Coude PVC", ["Colle PVC", "pot"], ["Ruban téflon", "rouleau"]],
      Électricité: [["Câble électrique", "mètre"], "Interrupteur", "Prise électrique", "Ampoule LED", "Disjoncteur"],
      "Peinture et serrurerie": [["Peinture à eau", "pot"], ["Peinture à huile", "pot"], "Pinceau", "Rouleau à peinture", "Cadenas", "Serrure"],
    },
  },
  {
    code: "electronique",
    label: "Électronique et électroménager",
    categories: {
      "Image et son": ["Téléviseur 32 pouces", "Téléviseur 43 pouces", "Téléviseur 55 pouces", "Décodeur", "Barre de son", "Radio", "Support mural TV", "Câble HDMI"],
      Informatique: ["Ordinateur portable", "Imprimante", "Souris", "Clavier", "Disque dur externe", "Routeur Wi-Fi"],
      Cuisine: ["Réfrigérateur", "Congélateur", "Cuisinière à gaz", "Micro-ondes", "Mixeur", "Bouilloire électrique", "Cafetière", "Friteuse"],
      "Maison et climatisation": ["Machine à laver", "Fer à repasser", "Aspirateur", "Ventilateur", "Climatiseur"],
      Énergie: ["Multiprise", "Régulateur de tension", "Pile", "Lampe rechargeable", "Groupe électrogène"],
    },
  },
];

export const STARTER_TRADES: StarterTrade[] = TRADES.map(({ code, label, categories }) => ({
  code,
  label,
  groups: Object.entries(categories).map(([category, entries]) => ({
    category,
    products: entries.map((entry) => {
      const [name, unit] = typeof entry === "string" ? [entry, "unité"] : entry;
      return { key: `${code}:${name}`, name, unit, category };
    }),
  })),
}));
