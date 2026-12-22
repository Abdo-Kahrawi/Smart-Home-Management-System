# Relational Algebra and Query Optimization

## Files

- [RelaX dataset](dataset/SHEMS_RelaX_Dataset.txt): import the entire group into RelaX.
- [JSON fixture](dataset/SHEMS_Sample_Data.json): the same synthetic records for later SQL seeding.
- [Copy-ready queries](queries/SHEMS_RelaX_Queries.txt): execute one query or optimization version at a time, including its assignments.
- [Query report](queries/SHEMS_Relational_Algebra_Queries.md): descriptions, operations, expected results and optimization explanations.
- [Validation and evidence](VALIDATION.md): query trees, before/after optimization screenshots and status.

## RelaX execution

1. Open https://dbis-uibk.github.io/relax/.
2. Open the group editor and paste the complete dataset text.
3. Preview the group, then load it in the calculator.
4. Copy and run each numbered query separately in the relational algebra editor.
5. Compare the result with the report. The query trees are in the query_trees directory.
6. Compare each optimization's Before and After. The final results must be equivalent; the intermediate row counts are not runtime benchmarks.

## Remaining evidence

Execute the corrected Q11 (expected two rows), then save the actual tree as query_trees/Q11.webp. The previously supplied Q11 image was a duplicate of Q10 and was intentionally excluded. Preserve its result-table screenshot separately if required by the instructor.

The final copy-ready queries include the corrected formulations for Q08, Q11, Q28 and OPT03 used during testing.
