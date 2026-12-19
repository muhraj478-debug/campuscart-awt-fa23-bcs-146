"""Build a release ZIP using Python's standard library; excludes local/private state."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
out=root/'output'
out.mkdir(exist_ok=True)
archive=out/'CampusCart_Complete_Project.zip'
blocked={'node_modules','.next','dist','.data','.git','test-results','output','__pycache__'}
with ZipFile(archive,'w',ZIP_DEFLATED,compresslevel=9) as bundle:
    for file in sorted(root.rglob('*')):
        rel=file.relative_to(root)
        if not file.is_file() or any(part in blocked for part in rel.parts): continue
        if file.name.startswith('.env') and file.name!='.env.example': continue
        if file.suffix in {'.tsbuildinfo','.pyc','.log'}: continue
        bundle.write(file,'CampusCart/'+rel.as_posix())
    guide=out/'CampusCart_Project_Guide.pdf'
    if guide.exists(): bundle.write(guide,'CampusCart/CampusCart_Project_Guide.pdf')
print(archive)
