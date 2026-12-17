(function () {
  "use strict";

  const search = document.getElementById("project-search");
  const kind = document.getElementById("project-kind");
  const list = document.getElementById("repository-list");
  const count = document.getElementById("directory-count");
  const empty = document.getElementById("directory-empty");
  const error = document.getElementById("directory-error");
  if (!search || !kind || !list || !count || !empty || !error) return;

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function safeLink(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  }

  function makeCard(repository) {
    const article = element("article", "directory-card");
    const top = element("div", "directory-card-top");
    top.append(element("span", "directory-kind", repository.kind === "software" ? "SOFTWARE" : "ORGANIZATION RESOURCE"));
    top.append(element("span", "directory-maturity", repository.maturity));
    article.append(top);
    article.append(element("p", "project-category", repository.category));
    const heading = element("h3");
    const repoUrl = safeLink(repository.repository);
    if (repoUrl) {
      const link = element("a", "", repository.name + " ↗");
      link.href = repoUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      heading.append(link);
    } else {
      heading.textContent = repository.name;
    }
    article.append(heading);
    article.append(element("p", "directory-description", repository.description));
    const links = element("div", "project-links");
    if (repoUrl) {
      const source = element("a", "", "Source repository");
      source.href = repoUrl;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      links.append(source);
    }
    const detailsUrl = safeLink(repository.details);
    if (detailsUrl) {
      const details = element("a", "", repository.kind === "software" ? "Project overview" : "Resource details");
      details.href = detailsUrl;
      details.target = "_blank";
      details.rel = "noopener noreferrer";
      links.append(details);
    }
    const docsUrl = safeLink(repository.documentation);
    if (docsUrl) {
      const docs = element("a", "", "Documentation");
      docs.href = docsUrl;
      docs.target = "_blank";
      docs.rel = "noopener noreferrer";
      links.append(docs);
    }
    article.append(links);
    return article;
  }

  function render(repositories) {
    const query = search.value.trim().toLocaleLowerCase();
    const selectedKind = kind.value;
    const filtered = repositories.filter((repository) => {
      if (selectedKind !== "all" && repository.kind !== selectedKind) return false;
      const searchable = [repository.name, repository.category, repository.description, repository.maturity].join(" ").toLocaleLowerCase();
      return searchable.includes(query);
    });
    list.replaceChildren(...filtered.map(makeCard));
    count.textContent = filtered.length + " of " + repositories.length + " public repositories";
    empty.hidden = filtered.length !== 0;
  }

  fetch("data/repositories.json")
    .then((response) => {
      if (!response.ok) throw new Error("Catalog request failed: " + response.status);
      return response.json();
    })
    .then((catalog) => {
      if (!catalog || catalog.schema_version !== 1 || catalog.organization !== "SneppX" || !Array.isArray(catalog.repositories)) {
        throw new Error("Unsupported repository catalog");
      }
      const repositories = catalog.repositories.filter((item) =>
        item && typeof item.name === "string" &&
        ["software", "organization-resource"].includes(item.kind) &&
        typeof item.category === "string" &&
        typeof item.description === "string" &&
        typeof item.maturity === "string"
      );
      if (repositories.length !== catalog.repositories.length) throw new Error("Invalid repository catalog entry");
      search.addEventListener("input", () => render(repositories));
      kind.addEventListener("change", () => render(repositories));
      render(repositories);
    })
    .catch(() => {
      count.textContent = "Repository directory unavailable";
      error.hidden = false;
    });
})();
