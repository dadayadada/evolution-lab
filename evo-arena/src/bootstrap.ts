'use strict';
const practice = document.documentElement.hasAttribute('data-practice');
const tourSource = practice ? '' : '<!doctype html>' + document.documentElement.outerHTML;
