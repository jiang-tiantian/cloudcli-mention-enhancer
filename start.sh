#!/bin/sh
set -eu

# The image entrypoint has already run its optional npm updates.
if ! sh "$(dirname "$0")/install.sh"; then
  echo '[mention-enhancer] Installation failed. Continuing with existing CloudCLI files.' >&2
fi

if [ "$#" -eq 0 ]; then
  set -- cloudcli start
fi
exec "$@"
