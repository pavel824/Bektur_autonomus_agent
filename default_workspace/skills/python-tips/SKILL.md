---
id: python-tips
name: Python Tips
description: Useful Python programming tips and best practices
---

# Python Tips & Tricks Skill

## Virtual Environments
```bash
python -m venv venv           # Create virtual env
source venv/bin/activate      # Activate (Linux/Mac)
venv\Scripts\activate         # Activate (Windows)
pip freeze > requirements.txt # Save dependencies
pip install -r requirements.txt # Install from file
```

## Common Patterns

### List Comprehension
```python
squares = [x**2 for x in range(10)]
filtered = [x for x in items if x > 5]
```

### Dictionary Comprehension
```python
squares_dict = {x: x**2 for x in range(5)}
```

### Lambda Functions
```python
multiply = lambda x, y: x * y
sorted_list = sorted(items, key=lambda x: x['name'])
```

### Context Managers
```python
with open('file.txt') as f:
    content = f.read()
# File automatically closed
```

## Debugging Tips
- Use `print()` or `logging` module
- Use `pdb` debugger: `import pdb; pdb.set_trace()`
- Use `assert` for sanity checks
- Use type hints for better code clarity

## Performance Tips
- Use list comprehensions instead of loops
- Use generators for large datasets
- Profile with `cProfile` module
- Use `timeit` for timing code snippets
