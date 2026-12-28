#!/bin/sh
# run in this folder with bpy (Blender as a Python module), numpy, scipy and Pillow installed; the pictures and shapes come out in $1
mkdir -p out
for k in hatch sedan suv van coupe; do python car.py $k; done
python carpaint.py hatch sedan suv van coupe
python carpack.py "$1" && python carpack.py "$1" coupe
# the supercar, the open classic and the motorcycle: bodies with pictures of their own (kit.py: solid parts that carry their colour)
mkdir -p "$1"; for k in super open; do python car.py $k && python finepaint.py $k && python carpack.py "$1" $k && python parts.py $k "$1" && python parts.py $k "$1" small; done
# the cabins, fitted into the bodies above
for k in coupe hatch sedan suv van super; do python cabin.py $k "$1"; python cabin.py $k "$1" small; done
python bike.py "$1"; python bike.py "$1" small keep=.30
