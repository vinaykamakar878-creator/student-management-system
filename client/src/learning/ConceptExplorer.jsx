import React, { useState } from "react";
import Prism from "prismjs";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-tsx";
import index from "virtual:concept-index";
import "./ConceptExplorer.css";

const categories = [...new Set(index.concepts.map((concept) => concept.category))];

function ConceptExplorer() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");
  const [selectedId, setSelectedId] = useState("");
  const [occurrenceIndex, setOccurrenceIndex] = useState(0);
  const [context, setContext] = useState("function");
  const [copyMessage, setCopyMessage] = useState("");

  const matchingConcepts = index.concepts.filter((concept) =>
    (category === "All categories" || concept.category === category) &&
    `${concept.name} ${concept.definition} ${concept.category}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const selected = selectedId === "review"
    ? { name: "Needs verification", occurrences: index.needsReview }
    : matchingConcepts.find((concept) => concept.id === selectedId) || matchingConcepts[0];
  const occurrences = selected?.occurrences ?? [];
  const currentIndex = Math.min(occurrenceIndex, occurrences.length - 1);
  const occurrence = occurrences[currentIndex];
  const lines = occurrence ? index.files[occurrence.file].split("\n") : [];
  const start = occurrence && context === "occurrence" ? occurrence.start
    : occurrence && context === "function" ? occurrence.contextStart : 1;
  const end = occurrence && context === "occurrence" ? occurrence.end
    : occurrence && context === "function" ? occurrence.contextEnd : lines.length;
  const visibleLines = lines.slice(start - 1, end);
  const language = occurrence?.file.endsWith(".tsx") ? "tsx"
    : occurrence?.file.endsWith(".ts") ? "typescript"
      : occurrence?.file.endsWith(".jsx") ? "jsx" : "javascript";
  const groups = {};
  for (const item of occurrences) {
    if (!groups[item.file]) groups[item.file] = [];
    groups[item.file].push(item);
  }

  function chooseConcept(id) {
    setSelectedId(id);
    setOccurrenceIndex(0);
    setCopyMessage("");
  }

  function chooseOccurrence(number) {
    setOccurrenceIndex(number);
    setCopyMessage("");
  }

  async function copyCode() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable in this browser.");
      await navigator.clipboard.writeText(visibleLines.join("\n"));
      setCopyMessage("Code copied.");
    } catch (error) {
      setCopyMessage(`Unable to copy code: ${error instanceof Error ? error.message : "unknown error"}`);
    }
  }

  return (
    <section className="concept-explorer" aria-labelledby="explorer-heading">
      <p className="eyebrow">Learn from this project</p>
      <h2 id="explorer-heading">Explore code concepts</h2>
      <p>Find concepts in the actual application and follow each occurrence to its source.</p>
      <div className="explorer-filters">
        <label>
          Search concepts
          <input type="search" value={search} onChange={(event) => {
            setSearch(event.target.value);
            chooseConcept("");
          }} placeholder="For example, useState or find" />
        </label>
        <label>
          Category
          <select value={category} onChange={(event) => {
            setCategory(event.target.value);
            chooseConcept("");
          }}>
            <option>All categories</option>
            {categories.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </div>
      <div className="explorer-layout">
        <div className="explorer-concepts" aria-label="Concepts">
          <p>{matchingConcepts.length} concepts found</p>
          {matchingConcepts.map((concept) => (
            <button type="button" key={concept.id} aria-pressed={selected?.id === concept.id}
              onClick={() => chooseConcept(concept.id)}>
              <span>{concept.name}</span><span>{concept.occurrences.length}</span>
            </button>
          ))}
          {index.needsReview.length > 0 && (
            <button type="button" aria-pressed={selectedId === "review"} onClick={() => chooseConcept("review")}>
              <span>Needs verification</span><span>{index.needsReview.length}</span>
            </button>
          )}
        </div>
        <div className="explorer-detail">
          {!selected && <p>No matching concepts found.</p>}
          {selected && (
            <>
              <h3>{selected.name}</h3>
              {selected.id ? (
                <>
                  <p>{selected.definition}</p>
                  <p><strong>Why it is used:</strong> {selected.reason}</p>
                </>
              ) : (
                <p>These method calls could not be proven to operate on an array. Inspect their receivers before classifying them.</p>
              )}
              {occurrence && (
                <>
                  <p><strong>{occurrences.length}</strong> occurrences across <strong>{Object.keys(groups).length}</strong> files.</p>
                  <label className="explorer-location">
                    Source location
                    <select value={currentIndex} onChange={(event) => chooseOccurrence(Number(event.target.value))}>
                      {Object.entries(groups).map(([file, entries]) => (
                        <optgroup label={file} key={file}>
                          {entries.map((item) => (
                            <option key={item.id} value={occurrences.indexOf(item)}>
                              Line {item.start}{item.end !== item.start ? `–${item.end}` : ""} · {item.scope}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <div className="explorer-actions">
                    <button type="button" disabled={currentIndex === 0} onClick={() => chooseOccurrence(currentIndex - 1)}>Previous</button>
                    <span>{currentIndex + 1} / {occurrences.length}</span>
                    <button type="button" disabled={currentIndex === occurrences.length - 1} onClick={() => chooseOccurrence(currentIndex + 1)}>Next</button>
                  </div>
                  <p><strong>In this application:</strong> {occurrence.explanation}</p>
                  <p className="explorer-path">{occurrence.file}:{occurrence.start}{occurrence.end !== occurrence.start ? `–${occurrence.end}` : ""} · {occurrence.scope}</p>
                  <div className="explorer-actions">
                    <label>
                      View
                      <select value={context} onChange={(event) => setContext(event.target.value)}>
                        <option value="occurrence">Occurrence</option>
                        <option value="function">Function context</option>
                        <option value="file">Full file</option>
                      </select>
                    </label>
                    <button type="button" onClick={copyCode}>Copy displayed code</button>
                    <span role="status">{copyMessage}</span>
                  </div>
                  <pre className="explorer-code" aria-label={`Source code from ${occurrence.file}`}><code>
                    {visibleLines.map((line, offset) => {
                      const lineNumber = start + offset;
                      return <span className={`explorer-code-line${lineNumber >= occurrence.start && lineNumber <= occurrence.end ? " is-highlighted" : ""}`} key={lineNumber}>
                        <span className="explorer-line-number" aria-hidden="true">{lineNumber}</span>
                        <span dangerouslySetInnerHTML={{ __html: Prism.highlight(line, Prism.languages[language], language) }} />
                      </span>;
                    })}
                  </code></pre>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default ConceptExplorer;
