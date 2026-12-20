#!/bin/sh
# Disposable exercise only. Never applies a patch to the caller's repository.
set -eu
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR GIT_OBJECT_DIRECTORY
lab=$(mktemp -d)
trap 'rm -rf "$lab"' EXIT
cd "$lab"
git init -q demo
cd demo
git config user.name Fixture
git config user.email fixture@example.invalid
git config core.hooksPath /dev/null
git config commit.gpgsign false
printf 'label=old\nlimit=10\nnotes=old\n' > config
git add config
git commit -qm baseline
base=$(git rev-parse HEAD)
printf 'label=staged\nlimit=10\nnotes=old\n' > config
git add config
printf 'label=staged\nlimit=11\nnotes=local\n' > config
echo "grep -qx 'limit=11' config" > check.sh
cp config ../original
index=$(git write-tree)
git ls-files --others --exclude-standard > ../new
# Construct the candidate and expected residual index independently.
candidate() { GIT_INDEX_FILE="$lab/candidate" git "$@"; }
candidate read-tree HEAD
blob=$(printf 'label=old\nlimit=11\nnotes=old\n' | git hash-object -w --stdin)
candidate update-index --cacheinfo "100644,$blob,config"
candidate add check.sh
tree=$(candidate write-tree)
candidate diff --cached
mkdir ../verify
candidate checkout-index -a --prefix="$lab/verify/"
(cd ../verify && sh check.sh)
printf 'label=staged\nlimit=11\nnotes=old\n' > ../expected
candidate diff --cached -U0 > ../mine.patch
unchanged() {
  test "$(git write-tree)" = "$index"
  cmp config ../original
  cmp check.sh ../verify/check.sh
  git ls-files --others --exclude-standard > ../current
  cmp ../new ../current
}
test "$(git rev-parse HEAD)" = "$base"
unchanged
git apply --cached --check --unidiff-zero ../mine.patch
candidate commit -qm 'Fix limit and add check'
test "$(git rev-parse HEAD^)" = "$base"
test "$(git rev-parse HEAD^{tree})" = "$tree"
unchanged
git apply --cached --unidiff-zero ../mine.patch
git show :config > ../actual
cmp ../actual ../expected
cmp config ../original
git diff --cached --exit-code -- check.sh
test "$(git status --short)" = 'MM config'
git diff --cached
git diff
echo 'PASS candidate, new test and residual edits'
