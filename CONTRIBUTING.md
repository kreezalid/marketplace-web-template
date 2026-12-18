# Contributing

Issues and pull requests are welcome: a bug, a page that renders differently from the hosted storefront, a missing translation, a change that makes the template easier to adapt.

## How a pull request lands

This repository is a mirror. The template is developed in Kreezalid's main repository, and every change merged there is pushed here with its history. A pull request is therefore not merged on GitHub:

1. We review it here, on GitHub.
2. Once it is ready, the team applies your commits to the main repository, with you as their author, and runs them through our checks.
3. The next push of the mirror brings them back here, and we close the pull request with a link to the commit.

Your commits keep your name and email. Only the commit hashes change.

## Before you open one

- Run the checks the main repository runs on every change:

  ```sh
  npm run typecheck
  npm run lint
  npm test
  npm run build
  ```

- Write commit messages in English, in the imperative, about the behavior: `fix: keep the search filters on the next page`, not `fixed stuff`.
- Keep a pull request to one subject. Three fixes are three pull requests.
- A new interface string goes into the four files of `messages/`. If you do not speak one of the languages, copy the English text there and say so in the pull request.
- The template calls the Front API through `@kreezalid/sdk` only. If it lacks an endpoint, open an issue on [kreezalid-sdk-js](https://github.com/kreezalid/kreezalid-sdk-js) as well.

## Questions about the API

The [developer portal](https://developers.kreezalid.com) documents the Front API. For a question about your marketplace, such as opening its Front API to external fronts, write to support@kreezalid.com.

## Security

Do not open a public issue for a security problem. Write to security@kreezalid.com.
