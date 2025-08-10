// Customize offices, categories, agencies, and validation here
const CONFIG = {
  BRAND: {
    name: "SCRAM of California",
    tagline: "Northern California Operations — Daily Activity Tracker",
    contact: "708 Winslow St, Redwood City, CA • sanmateooffice@scramca.com"
  },
  SHEETS: {
    WEBAPP_URL: "" // e.g., "https://script.google.com/macros/s/XXXXX/exec"
  },
  CATEGORIES: [
    "Installation","Maintenance","Client Call","Court","Admin","Travel","Training","Collections","Other"
  ],
  OFFICES: [
    { id: "RWC", name: "Redwood City", county: "San Mateo",
      agencies: ["San Mateo Probation", "Collaborative Courts - San Mateo", "Pretrial Services - San Mateo"] },
    { id: "MTY", name: "Monterey", county: "Monterey",
      agencies: ["Monterey Probation", "Collaborative Courts - Monterey"] },
    { id: "SAC", name: "Sacramento", county: "Sacramento",
      agencies: ["Sacramento Probation", "Pretrial Services - Sacramento"] },
    { id: "SOL", name: "Solano", county: "Solano",
      agencies: ["Solano Probation", "Collections Unit - Solano"] },
    { id: "BUT", name: "Butte", county: "Butte",
      agencies: ["Butte Probation", "Treatment Court - Butte"] },
    { id: "MRN", name: "Marin", county: "Marin",
      agencies: ["Marin Probation", "Collaborative Courts - Marin"] }
  ],
  VALIDATION: {
    default: {
      requiredForCategory: {
        "Court": ["agency","client"],
        "Installation": ["location","client"],
        "Maintenance": ["location","client"],
        "Client Call": ["client"],
        "Collections": ["client"],
      },
      alwaysRequired: ["office"],
    },
    SOL: {
      requiredForCategory: {
        "Collections": ["client","agency"]
      }
    }
  }
};
