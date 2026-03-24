export const MG_TEMPLATES = {
  default: {
    label: "CAF default",
    desc: "Standard ALZ with Corp and Online archetypes",
    tree: [
      {
        id: "root",
        name: "{prefix}",
        children: [
          {
            id: "platform",
            name: "Platform",
            children: [
              { id: "mgmt", name: "Management" },
              { id: "conn", name: "Connectivity" },
              { id: "ident", name: "Identity" },
            ],
          },
          {
            id: "lz",
            name: "Landing zones",
            children: [
              { id: "corp", name: "Corp" },
              { id: "online", name: "Online" },
            ],
          },
          { id: "sandbox", name: "Sandbox" },
          { id: "decomm", name: "Decommissioned" },
        ],
      },
    ],
  },
  simple: {
    label: "Simplified",
    desc: "Without Corp/Online split",
    tree: [
      {
        id: "root",
        name: "{prefix}",
        children: [
          {
            id: "platform",
            name: "Platform",
            children: [
              { id: "mgmt", name: "Management" },
              { id: "conn", name: "Connectivity" },
              { id: "ident", name: "Identity" },
            ],
          },
          { id: "lz", name: "Landing zones" },
          { id: "sandbox", name: "Sandbox" },
        ],
      },
    ],
  },
};