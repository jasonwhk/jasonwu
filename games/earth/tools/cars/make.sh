#!/bin/sh
# run in this folder with bpy (Blender as a Python module), numpy, scipy and Pillow installed; the pictures and shapes come out in $1
mkdir -p out
for k in hatch sedan suv van coupe; do python car.py $k; done
python carpaint.py hatch sedan suv van coupe
python carpack.py "$1" && python carpack.py "$1" coupe
