import { request } from "./methods.mjs";

const methodsWithoutBody = ["get", "delete"];

const createHtmlTag = config => {
  const tagName = config.tagName !== undefined ? config.tagName : "div";
  const tag = document.createElement(tagName);

  if (config.text !== undefined) {
    const text = document.createTextNode(config.text);
    tag.appendChild(text);
  }

  if (config.classNames !== undefined) {
    config.classNames.forEach(className => tag.classList.add(className));
  }

  if (config.event !== undefined) {
    tag.addEventListener(config.event.type, config.event.cb);
  }

  if (config.id !== undefined) {
    tag.id = config.id;
  }

  if (config.placeholder !== undefined) {
    tag.placeholder = config.placeholder;
  }

  const label = config.label || config.placeholder;
  if (label !== undefined) {
    tag.setAttribute("aria-label", label);
  }

  if (config.type !== undefined) {
    tag.type = config.type;
  }

  if (config.value !== undefined) {
    tag.value = config.value;
  }

  return tag;
};

const showStatus = (statusTag, text, isError) => {
  statusTag.textContent = text;
  statusTag.classList.toggle("status-error", isError);
};

const showResults = (result, statusTag, responseBoxTag) => {
  const status = `${result.status} ${result.statusText}`.trim();
  showStatus(statusTag, `${status} - ${result.time} ms`, !result.ok);

  // textContent, so that HTML in a response is never executed
  responseBoxTag.textContent =
    typeof result.data === "string"
      ? result.data
      : JSON.stringify(result.data, null, 2);
};

const createRowHtml = ({ keyName, valueName }) => {
  const rowTag = createHtmlTag({ classNames: ["post-container"] });
  const keyInputTag = createHtmlTag({
    tagName: "input",
    classNames: ["post"],
    placeholder: keyName
  });
  const valueInputTag = createHtmlTag({
    tagName: "input",
    classNames: ["post"],
    placeholder: valueName
  });

  let isLastRow = true;
  const button = createHtmlTag({
    tagName: "button",
    classNames: ["btn-helper"],
    type: "button",
    text: "Add next row",
    event: {
      type: "click",
      cb: () => {
        if (!isLastRow) {
          rowTag.remove();
          return;
        }

        isLastRow = false;
        button.textContent = "Remove line";
        rowTag.parentElement.appendChild(createRowHtml({ keyName, valueName }));
      }
    }
  });

  rowTag.appendChild(keyInputTag);
  rowTag.appendChild(valueInputTag);
  rowTag.appendChild(button);

  return rowTag;
};

const createRowsHtml = names => {
  const rowsTag = createHtmlTag({});
  rowsTag.appendChild(createRowHtml(names));
  return rowsTag;
};

// Returns [key, value] pairs, without the rows that have no key
const readRows = rowsTag =>
  [...rowsTag.children]
    .map(row => [...row.querySelectorAll("input")].map(input => input.value))
    .map(([key, value]) => [key.trim(), value])
    .filter(([key]) => key !== "");

const createSelectHtml = ({ label, options, onChange }) => {
  const selectTag = createHtmlTag({
    tagName: "select",
    classNames: ["user-select"],
    label,
    event: { type: "change", cb: onChange }
  });

  options.forEach(({ value, text }) => {
    selectTag.appendChild(createHtmlTag({ tagName: "option", value, text }));
  });

  return selectTag;
};

const createSectionHtml = title => {
  const sectionTag = createHtmlTag({
    tagName: "section",
    classNames: ["request-section"]
  });
  const headerTag = createHtmlTag({ classNames: ["section-header"] });
  headerTag.appendChild(
    createHtmlTag({ tagName: "h2", classNames: ["section-title"], text: title })
  );
  sectionTag.appendChild(headerTag);

  return { sectionTag, headerTag };
};

const createHeadersEditor = () => {
  const { sectionTag } = createSectionHtml("Headers");
  const rowsTag = createRowsHtml({
    keyName: "Header name",
    valueName: "Header value"
  });
  sectionTag.appendChild(rowsTag);

  return { sectionTag, getHeaders: () => readRows(rowsTag) };
};

const createBodyEditor = () => {
  const { sectionTag, headerTag } = createSectionHtml("Body");
  const rowsTag = createRowsHtml({ keyName: "Key", valueName: "Value" });
  const rawTag = createHtmlTag({
    tagName: "textarea",
    classNames: ["raw-body", "hide"],
    placeholder: '{ "title": "hello", "tags": [1, 2] }',
    label: "Raw JSON body"
  });
  rawTag.spellcheck = false;

  const modeSelectTag = createSelectHtml({
    label: "Body format",
    options: [
      { value: "rows", text: "Key / value" },
      { value: "raw", text: "Raw JSON" }
    ],
    onChange: () => {
      const isRaw = modeSelectTag.value === "raw";
      rowsTag.classList.toggle("hide", isRaw);
      rawTag.classList.toggle("hide", !isRaw);
    }
  });

  headerTag.appendChild(modeSelectTag);
  sectionTag.appendChild(rowsTag);
  sectionTag.appendChild(rawTag);

  // Throws a SyntaxError when the raw body is not valid JSON
  const getBody = () => {
    if (modeSelectTag.value === "rows") {
      return JSON.stringify(Object.fromEntries(readRows(rowsTag)));
    }

    if (rawTag.value.trim() === "") {
      return undefined;
    }

    // Sent exactly as typed, so large numbers keep their precision
    JSON.parse(rawTag.value);
    return rawTag.value;
  };

  return { sectionTag, getBody, focusRaw: () => rawTag.focus() };
};

const normalizeUrl = value => {
  const url = value.trim();
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(url);

  // paths like /posts stay relative to the current page
  if (url === "" || hasScheme || url.startsWith("/")) {
    return url;
  }

  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])([:/?#]|$)/i.test(url);
  return `${isLocal ? "http" : "https"}://${url}`;
};

const sendRequest = async ({
  methodSelectTag,
  inputTag,
  buttonSendTag,
  statusTag,
  responseBoxTag,
  headersEditor,
  bodyEditor
}) => {
  const url = normalizeUrl(inputTag.value);
  inputTag.value = url;

  if (url === "") {
    showStatus(statusTag, "Enter a URL first", true);
    responseBoxTag.textContent = "";
    inputTag.focus();
    return;
  }

  const method = methodSelectTag.value;
  const headers = headersEditor.getHeaders();
  let body;

  if (!methodsWithoutBody.includes(method)) {
    try {
      body = bodyEditor.getBody();
    } catch (error) {
      showStatus(statusTag, "The body is not valid JSON", true);
      responseBoxTag.textContent = error.message;
      bodyEditor.focusRaw();
      return;
    }
  }

  buttonSendTag.disabled = true;
  showStatus(statusTag, "Sending...", false);
  responseBoxTag.textContent = "";

  try {
    const result = await request({ method, url, headers, body });
    showResults(result, statusTag, responseBoxTag);
  } catch (error) {
    showStatus(statusTag, "Request failed", true);
    responseBoxTag.textContent = `${error.message}\n\nCheck the URL and your connection. The API may also not allow requests from browsers (CORS).`;
  } finally {
    buttonSendTag.disabled = false;
  }
};

export const createPostmanAppGui = config => {
  const wrapperTag = createHtmlTag({ tagName: "main" });

  const headersEditor = createHeadersEditor();
  const bodyEditor = createBodyEditor();

  const requestRowTag = createHtmlTag({ classNames: ["box-form"] });
  const methodSelectTag = createSelectHtml({
    label: "Request method",
    options: config.methods.map(method => ({ value: method, text: method })),
    onChange: () => updateBodyVisibility()
  });
  const updateBodyVisibility = () => {
    bodyEditor.sectionTag.classList.toggle(
      "hide",
      methodsWithoutBody.includes(methodSelectTag.value)
    );
  };
  updateBodyVisibility();
  requestRowTag.appendChild(methodSelectTag);

  const inputTag = createHtmlTag({
    tagName: "input",
    id: "source",
    placeholder: "https://api.example.com/posts",
    label: "Request URL"
  });
  requestRowTag.appendChild(inputTag);

  const statusTag = createHtmlTag({ classNames: ["status"] });
  statusTag.setAttribute("role", "status");

  const responseBoxTag = createHtmlTag({
    tagName: "pre",
    classNames: ["box-response"]
  });

  const buttonSendTag = createHtmlTag({
    tagName: "button",
    classNames: ["btn-send"],
    type: "submit",
    text: "Send Request"
  });
  requestRowTag.appendChild(buttonSendTag);

  const formTag = createHtmlTag({
    tagName: "form",
    event: {
      type: "submit",
      cb: event => {
        event.preventDefault();
        sendRequest({
          methodSelectTag,
          inputTag,
          buttonSendTag,
          statusTag,
          responseBoxTag,
          headersEditor,
          bodyEditor
        });
      }
    }
  });
  formTag.appendChild(requestRowTag);
  formTag.appendChild(headersEditor.sectionTag);
  formTag.appendChild(bodyEditor.sectionTag);
  wrapperTag.appendChild(formTag);

  wrapperTag.appendChild(statusTag);
  wrapperTag.appendChild(responseBoxTag);

  return wrapperTag;
};
