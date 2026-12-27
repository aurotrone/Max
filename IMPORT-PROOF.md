  File "<stdin>", line 13
    print(f"top-level DIRS: {sh(\"git ls-files node_stack/src | cut -d/ -f3 | sort -u | grep -v '\\.' | wc -l\")} (inhi ko subsystem bola gaya)")
                                                                                                                                                ^
SyntaxError: f-string expression part cannot include a backslash
