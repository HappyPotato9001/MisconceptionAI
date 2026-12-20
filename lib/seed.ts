export const seed = () =>
  Array.from({ length: 14 }, (_, day) =>
    Array.from({ length: 18 + (day % 6) }, (_, i) => ({
      id: "demo-" + day + "-" + i,
      classCode: "DEMO",
      skill:
        i < 5 + (day % 5)
          ? 0
          : i < 11 + (day % 3)
            ? 1
            : i < 15 + (day % 2)
              ? 2
              : 3 + ((i + day) % 10),
      resolved: (i + day) % 10 < 7,
      createdAt: new Date(Date.now() - 86400000 * (13 - day)),
    })),
  ).flat();
