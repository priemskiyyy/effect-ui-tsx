#!/usr/bin/env node
// The command line is compiled into dist. This file exists before a build, so a package manager
// can link the command at install time.
import "../dist/cli/cli.js"
